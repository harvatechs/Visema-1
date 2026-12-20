"""Visema Studio. Run as a single local ASGI worker."""

import asyncio
import json
import logging
import os
import secrets
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from pathlib import Path

import psutil
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

from align import peaks, word_starts

if getattr(sys, "frozen", False):
    MEIPASS = Path(sys._MEIPASS)
    HERE = MEIPASS / "studio"
    BASE = MEIPASS
    os.environ.setdefault("VISEMA_HOME", str(MEIPASS / "assets"))
    _bin = str(MEIPASS / "bin")
    if _bin not in os.environ.get("PATH", ""):
        os.environ["PATH"] = _bin + os.pathsep + os.environ.get("PATH", "")
    SAMPLE = Path(os.environ.get("STUDIO_SAMPLE", MEIPASS / "assets/tests/speaker.mp4"))
else:
    HERE = Path(__file__).resolve().parent
    BASE = HERE.parent
    sys.path.insert(0, str(BASE / "Visema-1/src"))
    os.environ.setdefault("VISEMA_HOME", str(BASE / "Main"))
    SAMPLE = Path(os.environ.get("STUDIO_SAMPLE", BASE / "Main/tests/speaker.mp4"))
HOME = Path(os.environ["VISEMA_HOME"])
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)
MAX_SIZE = 256 * 1024 * 1024
MAX_SECONDS = 300
FUSION = os.environ.get("STUDIO_FUSION") == "1"
FORMATS = "mov,matroska,webm,avi,mpegts,mpeg,flv,asf,ogg,h264,hevc"
FPS = 25
POOL = ThreadPoolExecutor(1)
BUSY = threading.BoundedSemaphore(1)
PROC = psutil.Process()
PROC.cpu_percent()
JOBS = {}
MODEL = None
LAST_RATE = None
START = time.time()
LOGGER = logging.getLogger("uvicorn.error")
OUTER = [
    61,
    185,
    40,
    39,
    37,
    0,
    267,
    269,
    270,
    409,
    291,
    375,
    321,
    405,
    314,
    17,
    84,
    181,
    91,
    146,
]
INNER = [
    78,
    191,
    80,
    81,
    82,
    13,
    312,
    311,
    310,
    415,
    308,
    324,
    318,
    402,
    317,
    14,
    87,
    178,
    88,
    95,
]


def cleanup():
    now = time.time()
    for key, job in list(JOBS.items()):
        if job.get("finished", now) < now - 1800:
            JOBS.pop(key, None)
            shutil.rmtree(job["dir"], ignore_errors=True)


@asynccontextmanager
async def lifespan(app):

    async def sweep():
        while True:
            await asyncio.sleep(60)
            cleanup()

    task = asyncio.create_task(sweep())
    yield
    task.cancel()
    for job in list(JOBS.values()):
        job["stop"] = True
    POOL.shutdown(wait=True)
    for job in list(JOBS.values()):
        shutil.rmtree(job["dir"], ignore_errors=True)


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=os.environ.get("STUDIO_HOSTS", "127.0.0.1,localhost,[::1]").split(
        ","
    ),
)


@app.middleware("http")
async def protect(request: Request, call_next):
    cross_site = request.headers.get("sec-fetch-site") == "cross-site"
    invalid_write = request.method != "GET" and request.headers.get("x-studio") != "1"
    if request.url.path.startswith("/api/") and (cross_site or invalid_write):
        return JSONResponse({"detail": "Use this Studio instance."}, status_code=403)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'"
    )
    if not request.url.path.startswith("/assets/"):
        response.headers["Cache-Control"] = "no-store"
    return response


def available():
    if FUSION and not (os.getenv("VISEMA_PLUGIN") or os.getenv("VISEMA_SECONDARY")):
        return False
    return all(
        p.is_file()
        for p in (
            HOME / "Visema-1.safetensors",
            HOME / "visema/unigram5000.model",
            HOME / "visema/unigram5000_units.txt",
            HOME / "visema/20words_mean_face.npy",
        )
    ) and bool(shutil.which("ffmpeg"))


@app.get("/api/status")
def health():
    return {
        "start": START,
        "fusion": FUSION,
        "ready": available(),
        "loaded": MODEL is not None,
        "cpu": round(PROC.cpu_percent() / (psutil.cpu_count() or 1), 1),
        "memory": PROC.memory_info().rss,
        "sample": SAMPLE.is_file(),
        "total": psutil.virtual_memory().total,
        "threads": min(4, psutil.cpu_count() or 1),
    }


def note(job, message):
    job["logs"].append([time.time(), message])


def check(job):
    if job["stop"]:
        raise InterruptedError


def can_remux(source):
    """Preserve original pixels for web-compatible, time-aligned video."""
    if not shutil.which("ffprobe"):
        return False
    try:
        probe = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-protocol_whitelist",
                "file",
                "-format_whitelist",
                FORMATS,
                "-select_streams",
                "v:0",
                "-show_entries",
                "stream=codec_name,pix_fmt,width,height,duration,start_time,nb_frames,avg_frame_rate,r_frame_rate:stream_side_data=rotation",
                "-of",
                "json",
                str(source),
            ],
            timeout=12,
            capture_output=True,
            check=True,
            creationflags=NO_WINDOW,
        )
        info = json.loads(probe.stdout)["streams"][0]
        duration = float(info["duration"])
        count = int(info["nb_frames"])
        ok = (
            info["codec_name"] == "h264"
            and info["pix_fmt"] == "yuv420p"
            and max(info["width"], info["height"]) <= 1280
            and info["r_frame_rate"] == info["avg_frame_rate"] == "25/1"
            and float(info["start_time"]) == 0
            and abs(duration * FPS - count) < 0.01
            and duration <= MAX_SECONDS
            and not any(i.get("rotation") for i in info.get("side_data_list", []))
        )
        return ok
    except (subprocess.SubprocessError, IndexError, KeyError, ValueError, TypeError):
        return False


def transcode(job):
    target = job["dir"] / "play.mp4"
    command = [
        "ffmpeg",
        "-nostdin",
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-format_whitelist",
        FORMATS,
        "-threads",
        "2",
        "-i",
        str(job["dir"] / "source"),
        "-map",
        "0:v:0",
        "-an",
        "-sn",
        "-dn",
        "-t",
        str(MAX_SECONDS + 1),
        "-vf",
        "fps=25,scale=w='min(1280,iw)':h='min(1280,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",
        "-map_metadata",
        "-1",
        "-c:v",
        "libx264",
        "-threads",
        "2",
        "-preset",
        "veryfast",
        "-crf",
        "19",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        str(target),
    ]
    if can_remux(job["dir"] / "source"):
        note(job, "Compatible H.264 stream · preserving source frames")
        command = command[: command.index("-vf")] + [
            "-c:v",
            "copy",
            "-map_metadata",
            "-1",
            "-movflags",
            "+faststart",
            str(target),
        ]
    with subprocess.Popen(
        command,
        stderr=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        creationflags=NO_WINDOW,
    ) as proc:
        try:
            while proc.poll() is None:
                check(job)
                if time.monotonic() - job["clock"] > 180:
                    raise ValueError("Video conversion timed out. Try a shorter clip.")
                time.sleep(0.15)
        finally:
            if proc.poll() is None:
                proc.kill()
    if proc.returncode or not target.exists():
        raise ValueError("No readable video track. Try an MP4, MOV or WebM file.")
    return target


def recognize(job, path):
    global MODEL, LAST_RATE
    import cv2
    import numpy as np

    cap = cv2.VideoCapture(str(path))
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    cap.release()
    if total < 8 or total > MAX_SECONDS * FPS:
        raise ValueError("Choose a video between 0.32 seconds and 5 minutes.")
    job.update(stage="Measuring waveform", total=total)
    audio = peaks(job["dir"] / "source", total, FORMATS, MAX_SECONDS)
    note(
        job,
        "Audio peaks measured for display"
        if audio
        else "Silent clip - plotting lip motion",
    )
    job.update(
        total=total, stage="Loading Visema-1" if MODEL is None else "Starting tracker"
    )
    note(job, f"Video decoded · {total} frames · 25 fps · muted preview")
    check(job)
    import torch

    torch.set_num_threads(min(4, psutil.cpu_count() or 1))
    from contextlib import ExitStack

    import mediapipe as mp
    from visema import Visema1
    from visema.video import align, detect, frames, normalize

    if MODEL is None:
        note(job, "Loading model weights into CPU memory")
        if FUSION:
            from visema.fusion import Fusion

            MODEL = Fusion(beam=4)
        else:
            MODEL = Visema1(beam=4)
    if FUSION:
        note(job, "Dual-decoder fusion enabled for research")
    note(job, f"Visema-1 Beta ready · CPU · {torch.get_num_threads()} threads · beam 4")
    check(job)
    import sentencepiece

    tokenizer = sentencepiece.SentencePieceProcessor(
        model_file=str(HOME / "visema/unigram5000.model")
    )
    vocab = {token: i for i, token in enumerate(MODEL.model.tokens)}
    masks, motion, captions = [], [], []
    processed = 0
    start = time.monotonic()
    job.update(active=start, rate=LAST_RATE)
    with ExitStack() as stack:
        detectors = [
            stack.enter_context(
                mp.solutions.face_detection.FaceDetection(model_selection=m)
            )
            for m in (1, 0)
        ]
        mesh = stack.enter_context(
            mp.solutions.face_mesh.FaceMesh(
                max_num_faces=1, refine_landmarks=True, min_detection_confidence=0.4
            )
        )
        stream = frames(path)
        while processed < total:
            n = min(125, total - processed)
            if total - processed - n < 20:
                n = total - processed
            job.update(stage="Tracking lips")
            note(job, f"Tracking lips · frames {processed + 1}–{processed + n}")
            gray, points = [], []
            for i in range(n):
                check(job)
                frame = next(stream, None)
                if frame is None:
                    raise ValueError(
                        "Video ended unexpectedly. Re-export the clip and retry."
                    )
                h, w = frame.shape[:2]
                if max(h, w) > 640:
                    scale = 640 / max(h, w)
                    frame = cv2.resize(
                        frame, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA
                    )
                h, w = frame.shape[:2]
                gray.append(cv2.cvtColor(frame, cv2.COLOR_RGB2GRAY))
                face = detect(frame, detectors)
                result = mesh.process(frame).multi_face_landmarks
                contour = None
                openness = 0
                if result:
                    lm = result[0].landmark
                    coords = np.array([(p.x * w, p.y * h) for p in lm])
                    center = (coords[13] + coords[14]) / 2
                    width = max(1, np.linalg.norm(coords[61] - coords[291]))
                    if face is None:
                        face = np.array(
                            [
                                coords[[33, 133]].mean(0),
                                coords[[362, 263]].mean(0),
                                coords[1],
                                center,
                            ]
                        )
                    if np.linalg.norm(center - face[3]) < width:
                        contour = np.round(coords[OUTER + INNER] / [w, h], 5).tolist()
                        openness = float(
                            np.linalg.norm(coords[13] - coords[14]) / width
                        )
                masks.append(contour)
                motion.append(round(openness, 4))
                points.append(face)
                job["tracked"] = processed + i + 1
            check(job)
            if sum(p is not None for p in points) < n / 2:
                raise ValueError(
                    "No consistent face in this section. Use a well-lit, front-facing speaker."
                )
            video = normalize(list(align(gray, points)))
            job.update(stage="Reading visual speech")
            note(job, f"Decoding {processed / FPS:.2f}–{(processed + n) / FPS:.2f} s")
            with torch.inference_mode():
                features = MODEL.model.encode_video(video)
                check(job)
                job["stage"] = "Aligning speech and captions"
                proposals = MODEL.proposals(features)
                if FUSION:
                    note(job, "Scoring additional transcript candidates")
                    extra, memory = MODEL.secondary.propose(video)
                    check(job)
                    candidates = list(dict.fromkeys([*proposals, *extra]))
                    if not extra:
                        raise ValueError("Second decoder returned no candidates.")
                    scores = MODEL.rescore(candidates, features, memory)
                    text = max(scores, key=lambda row: row["joint"])["text"].strip()
                else:
                    text = proposals[0].strip()
                logp = MODEL.model.ctc.log_softmax(features).cpu().numpy()
                positions = word_starts(
                    logp, tokenizer.encode(text, out_type=str), vocab, text
                )
            check(job)
            if text:
                captions.append(
                    {
                        "start": processed / FPS,
                        "end": (processed + n) / FPS,
                        "text": text,
                        "words": [(processed + t) / FPS for t in positions],
                    }
                )
            processed += n
            rate = processed / max(0.001, time.monotonic() - start)
            job.update(processed=processed, rate=rate)
            note(job, f"Decoded {processed}/{total} frames · {rate:.1f} fps")
    if not captions:
        raise ValueError(
            "No speech decoded. Try a clearer clip with visible lip movement."
        )
    LAST_RATE = rate
    job["result"] = {
        "captions": captions,
        "masks": masks,
        "wave": motion,
        "audio": audio,
        "fps": FPS,
    }
    note(
        job, f"Lip mask available on {sum(m is not None for m in masks)}/{total} frames"
    )


def process(job):
    try:
        job.update(stage="Preparing video")
        note(job, "Preparing muted playback")
        path = transcode(job)
        job["preview"] = True
        recognize(job, path)
        check(job)
        state = "complete"
        note(job, "Transcript ready")
    except InterruptedError:
        state = "cancelled"
        note(job, "Processing cancelled")
    except Exception as exc:
        state = "error"
        LOGGER.exception("Processing error")
        job["error"] = (
            str(exc)
            if isinstance(exc, ValueError)
            else "Processing failed. Try a shorter MP4 or check the server log."
        )
        note(job, job["error"])
    finally:
        try:
            (job["dir"] / "source").unlink(missing_ok=True)
        except OSError:
            LOGGER.warning("Source cleanup deferred to session expiry")
        if job["stop"]:
            state = "cancelled"
        if state != "complete":
            shutil.rmtree(job["dir"], ignore_errors=True)
        job.update(
            finished=time.time(), elapsed=time.monotonic() - job["clock"], state=state
        )
        BUSY.release()


@app.post("/api/jobs")
async def submit(request: Request, sample: bool = False):
    cleanup()
    if not available():
        raise HTTPException(503, "Check the local weights and FFmpeg installation.")
    if not BUSY.acquire(blocking=False):
        raise HTTPException(409, "Another clip is processing. Retry after it finishes.")
    folder = None
    try:
        if (
            request.headers.get("content-length", "0").isdigit()
            and int(request.headers.get("content-length", "0")) > MAX_SIZE
        ):
            raise HTTPException(413, "Choose a file up to 256 MiB.")
        if len(JOBS) >= 8:
            raise HTTPException(
                429, "Session limit reached. Remove a previous clip or wait for expiry."
            )
        folder = Path(tempfile.mkdtemp(prefix="visema-"))
        source = folder / "source"
        if sample:
            if not SAMPLE.is_file():
                raise HTTPException(404, "Sample unavailable.")
            shutil.copyfile(SAMPLE, source)
        else:
            size = 0
            with source.open("wb") as f:
                try:
                    async with asyncio.timeout(180):
                        async for data in request.stream():
                            size += len(data)
                            if size > MAX_SIZE:
                                raise HTTPException(413, "Choose a file up to 256 MiB.")
                            await asyncio.to_thread(f.write, data)
                except TimeoutError:
                    raise HTTPException(408, "Upload timed out. Try a smaller video.")
            if not size:
                raise HTTPException(400, "Empty video. Choose another file.")
        key = secrets.token_urlsafe(24)
        job = {
            "dir": folder,
            "clock": time.monotonic(),
            "stage": "Starting",
            "logs": [],
            "stop": False,
            "state": "running",
            "processed": 0,
            "tracked": 0,
            "total": 0,
            "preview": False,
        }
        JOBS[key] = job
        note(job, f"Received {source.stat().st_size / 1048576:.2f} MiB")
        POOL.submit(process, job)
        return {"id": key}
    except BaseException:
        BUSY.release()
        if folder:
            shutil.rmtree(folder, ignore_errors=True)
        raise


def lookup(key):
    current = JOBS.get(key)
    if current is None or current.get("finished", time.time()) < time.time() - 1800:
        raise HTTPException(404, "Session expired. Upload your clip again.")
    return current


@app.get("/api/jobs/{key}")
def status(key: str):
    job = lookup(key).copy()
    now = time.monotonic()
    response = {
        k: job[k]
        for k in (
            "state",
            "stage",
            "logs",
            "processed",
            "tracked",
            "total",
            "error",
            "preview",
        )
        if k in job
    }
    if "finished" in job:
        response["remaining"] = max(0, 1800 - (time.time() - job["finished"]))
    response["elapsed"] = job.get("elapsed", now - job["clock"])
    response["speed"] = (
        job["processed"] / max(0.001, now - job.get("active", now))
        if job["state"] == "running"
        else job.get("rate", 0)
    )
    if job.get("rate") and job["state"] == "running":
        eta = job["total"] / job["rate"] - (now - job["active"])
        if eta > 0:
            response["eta"] = max(1, round(eta, 1))
    return response


@app.get("/api/jobs/{key}/video")
def playback(key: str):
    job = lookup(key)
    if not job["preview"] or job["state"] in ("cancelled", "error"):
        raise HTTPException(404)
    return FileResponse(job["dir"] / "play.mp4", media_type="video/mp4")


@app.get("/api/jobs/{key}/result")
def result(key: str):
    job = lookup(key)
    if job["state"] != "complete":
        raise HTTPException(409)
    return job["result"]


@app.delete("/api/jobs/{key}")
def remove(key: str):
    job = lookup(key)
    if job["state"] == "running":
        job["stop"] = True
    else:
        JOBS.pop(key, None)
        shutil.rmtree(job["dir"], ignore_errors=True)
    return {"ok": True}


app.mount("/", StaticFiles(directory=HERE / "dist", html=True), name="studio")

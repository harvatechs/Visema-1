"""Single-speaker video input for Visema-1."""
from contextlib import ExitStack
from pathlib import Path

import av
import cv2
import numpy as np
import torch

from .assets import ROOT

FPS = 25


def frames(path):
    """Use FFmpeg's timestamp-aware fps filter, including the final buffered frames."""
    with Path(path).open("rb") as file, av.open(file) as container:
        if not container.streams.video:
            raise ValueError("No video stream")
        stream = container.streams.video[0]
        graph = av.filter.Graph()
        source = graph.add_buffer(template=stream)
        fps = graph.add("fps", str(FPS))
        sink = graph.add("buffersink")
        source.link_to(fps)
        fps.link_to(sink)
        graph.configure()
        from itertools import chain
        for frame in chain(container.decode(stream), [None]):
            source.push(frame)
            while True:
                try:
                    output = sink.pull()
                except (av.error.BlockingIOError, av.error.EOFError):
                    break
                yield output.to_ndarray(format="rgb24")


def detect(rgb, detectors):
    h, w = rgb.shape[:2]
    for detector in detectors:
        faces = detector.process(rgb).detections
        if faces:
            def area(face):
                box = face.location_data.relative_bounding_box
                return box.width * box.height
            points = max(faces, key=area).location_data.relative_keypoints
            return np.array([(p.x*w, p.y*h) for p in points[:4]])
    return None


def align(images, points):
    """Align faces in a single affine pass and crop 96x96 mouth regions."""
    mean = np.load(ROOT / "20words_mean_face.npy", allow_pickle=False)
    target = np.stack([mean[i:j].mean(0) for i, j in
                       [(36,42), (42,48), (31,36), (48,68)]])
    valid = [i for i, p in enumerate(points) if p is not None]
    if len(valid) < len(images) / 2:
        raise ValueError("Face visible in fewer than half the frames")
    values = np.stack([points[i] for i in valid]).reshape(len(valid), 8)
    track = np.stack([np.interp(np.arange(len(images)), valid, v)
                      for v in values.T], axis=1).reshape(-1, 4, 2)
    for i, image in enumerate(images):
        radius = min(6, i, len(images)-1-i)
        stable = track[i-radius:i+radius+1].mean(0)
        stable += track[i].mean(0) - stable.mean(0)
        matrix, _ = cv2.estimateAffinePartial2D(stable, target, method=cv2.LMEDS)
        if matrix is None or not np.isfinite(matrix).all():
            raise ValueError("Unstable facial landmarks")
        # Combine face alignment and translation to the mouth in one resampling.
        matrix[:, 2] = 48 - matrix[:, :2] @ stable[3]
        yield cv2.warpAffine(image, matrix, (96, 96))


def normalize(crops):
    # Scale, center crop and normalize grayscale mouth regions.
    x = torch.from_numpy(np.stack(crops)).float().div_(255)
    h, w = x.shape[-2:]
    if min(h, w) < 88:
        raise ValueError("Mouth crops must be at least 88x88")
    y, left = (h-88)//2, (w-88)//2
    return x[:, None, y:y+88, left:left+88].sub_(0.421).div_(0.165)


def segments(path, cropped=False, seconds=10):
    if not 1 <= seconds <= 20:
        raise ValueError("Segment length must be 1 to 20 seconds")
    with ExitStack() as stack:
        detectors = []
        if not cropped:
            import mediapipe as mp
            for mode in (1, 0):
                detectors.append(stack.enter_context(
                    mp.solutions.face_detection.FaceDetection(model_selection=mode)))
        images, points = [], []
        count = 0
        for rgb in frames(path):
            count += 1
            if not cropped:
                h, w = rgb.shape[:2]
                if max(h, w) > 640:
                    scale = 640 / max(h, w)
                    rgb = cv2.resize(rgb, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
                points.append(detect(rgb, detectors))
            gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
            if cropped and gray.shape != (96, 96):
                gray = cv2.resize(gray, (96, 96), interpolation=cv2.INTER_AREA)
            images.append(gray)
            if len(images) == seconds * FPS:
                yield normalize(images if cropped else list(align(images, points)))
                images, points = [], []
        if not count:
            raise ValueError("No decodable frames")
        if images:
            yield normalize(images if cropped else list(align(images, points)))

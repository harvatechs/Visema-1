import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  CssBaseline,
  LinearProgress,
  Menu,
  MenuItem,
  MenuList,
  Snackbar,
  ThemeProvider,
  createTheme,
  useMediaQuery,
} from "@mui/material";
import {
  Activity,
  ArrowUpFromLine,
  Check,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Copy,
  Cpu,
  Download,
  FileText,
  Layers,
  Maximize2,
  Minimize2,
  Play,
  Settings2,
  ShieldCheck,
  SquareTerminal,
  TextAlignStart,
  Trash2,
  Video,
  MemoryStick,
  CircleAlert,
  AudioLines,
  Subtitles,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-mono/400.css";
import { Study } from "./Study";
import { Sheet, Toggle, Tool, Player } from "./Controls";
import {
  phrase,
  clock,
  request,
  save,
  tap,
  type Health,
  type Job,
  type Result,
  type Log,
} from "./data";
import "./style.css";

const gold = getComputedStyle(document.documentElement)
  .getPropertyValue("--gold")
  .trim();
const family = '"Inter Variable", sans-serif';
const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: gold, contrastText: "#211806" },
    background: { default: "#0d0e10", paper: "#191a1e" },
    text: { primary: "#f3f2ee", secondary: "#a4a5ae" },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: family,
    button: { textTransform: "none", letterSpacing: "-.01em", fontWeight: 570 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
  },
});
const seconds = () => Date.now() / 1000;
const date = (t: number) => new Date(t * 1000).toTimeString().slice(0, 8);
const size = (n: number) =>
  n > 1073741824
    ? (n / 1073741824).toFixed(2) + " GB"
    : Math.round(n / 1048576) + " MB";
type Modal =
  "help" | "settings" | "download" | "privacy" | "reset" | "model" | null;
function useOption(
  name: string,
  initial: boolean,
): [boolean, (v: boolean) => void] {
  const [v, set] = useState(() => {
    try {
      return (localStorage.getItem(name) ?? String(initial)) === "true";
    } catch {
      return initial;
    }
  });
  return [
    v,
    (x) => {
      set(x);
      try {
        localStorage.setItem(name, String(x));
      } catch {
        /* In-memory settings in private mode. */
      }
    },
  ];
}
function restoredSession(): [string, string] {
  try {
    const { id, name } = JSON.parse(
      sessionStorage.getItem("visema-session") ?? "{}",
    );
    if (
      typeof id === "string" &&
      /^[a-zA-Z0-9_-]{32}$/.test(id) &&
      typeof name === "string"
    )
      return [id, name];
  } catch {}
  return ["", ""];
}
function App() {
  const [restored] = useState(restoredSession);
  const [health, setHealth] = useState<Health>(),
    [offline, setOffline] = useState(false);
  const [job, setJob] = useState<Job>(),
    [id, setId] = useState(restored[0]),
    [name, setName] = useState(restored[1]);
  const [result, setResult] = useState<Result>(),
    [error, setError] = useState(""),
    [upload, setUpload] = useState<number>();
  const [logs, setLogs] = useState<Log[]>([]),
    [clear, setClear] = useState(0);
  const [toast, notify] = useState(""),
    [modal, show] = useState<Modal>(null),
    [expanded, expand] = useState(false);
  const [open, terminal] = useState(true),
    [drag, setDrag] = useState(false),
    [time, setTime] = useState(0);
  const [scroll, setScroll] = useOption("scroll", true),
    [mask, setMask] = useOption("mask", true),
    [cc, setCC] = useOption("cc", false),
    [feedback, setFeedback] = useOption("feedback", true);
  const file = useRef<HTMLInputElement>(null),
    video = useRef<HTMLVideoElement>(null),
    consoleBox = useRef<HTMLDivElement>(null),
    transcript = useRef<HTMLDivElement>(null);
  const uploading = useRef<XMLHttpRequest | null>(null);
  const [modelMenu, setMenu] = useState<HTMLElement | null>(null);
  const mobile = useMediaQuery("(max-width:720px)");
  const [cancel, setCancel] = useState(false);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!result) return;
    const timeout = window.setTimeout(
      () => setExpired(true),
      Math.max(0, (job?.remaining ?? 1800) * 1000 - 1000),
    );
    return () => {
      clearTimeout(timeout);
      setExpired(false);
    };
  }, [result]);
  const online = health?.ready && !offline;
  const busy =
    upload !== undefined ||
    !!(id && !result && !error && job?.state !== "cancelled");
  const cues = result?.captions ?? [];
  const text = cues.map((c) => phrase(c.text)).join(" ");
  const active = cues.findIndex(
    (c, i) =>
      c.start <= time &&
      (c.end > time || (i === cues.length - 1 && c.end === time)),
  );
  const reduced = useMediaQuery("(prefers-reduced-motion:reduce)");
  useEffect(() => {
    let alive = true,
      init = true,
      timer: number;
    async function refresh() {
      try {
        const h = await request<Health>("status", {
          signal: AbortSignal.timeout(4500),
        });
        if (!alive) return;
        setHealth(h);
        setOffline(false);
        if (init) {
          const now = seconds();
          setLogs([
            [now, "Studio connected to local runtime"],
            [
              now,
              h.ready
                ? "Visema-1 Beta selected · CPU · " +
                  h.threads +
                  " threads" +
                  (h.fusion ? " · Research fusion" : "")
                : "Model assets or FFmpeg missing",
            ],
            [
              now,
              h.ready
                ? "Ready for video input"
                : "Check the server configuration",
            ],
          ]);
          init = false;
        }
      } catch {
        if (alive) setOffline(true);
      }
      if (alive) timer = window.setTimeout(refresh, 1500);
    }
    refresh();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);
  useEffect(() => {
    try {
      if (id)
        sessionStorage.setItem("visema-session", JSON.stringify({ id, name }));
      else sessionStorage.removeItem("visema-session");
    } catch {}
    if (!id) return;
    let alive = true,
      timer: number,
      failures = 0;
    async function poll() {
      try {
        const j = await request<Job>("jobs/" + id, {
          signal: AbortSignal.timeout(8000),
        });
        if (!alive) return;
        setJob(j);
        if (j.state === "complete") {
          const r = await request<Result>("jobs/" + id + "/result");
          if (!alive) return;
          setResult(r);
          tap(25);
          return;
        }
        if (j.state === "error") {
          setError(j.error || "Could not read this clip.");
          tap(35);
          return;
        }
        if (j.state === "cancelled") {
          reset();
          setCancel(false);
          notify("Processing cancelled");
          return;
        }
        failures = 0;
      } catch (e) {
        if (++failures >= 4) {
          if (alive) setError((e as Error).message);
          return;
        }
      }
      if (alive) timer = window.setTimeout(poll, 500);
    }
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [id]);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !modal) expand(false);
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [modal]);
  useEffect(() => {
    if (scroll && active >= 0) {
      const container = transcript.current;
      const target = container?.children[active] as HTMLElement | undefined;
      if (container && target)
        container.scrollTo({
          top:
            target.offsetTop -
            container.offsetHeight / 2 +
            target.offsetHeight / 2,
          behavior: reduced ? "instant" : "smooth",
        });
    }
  }, [active, scroll, reduced]);
  const entries: Log[] = [...logs, ...(job?.logs ?? [])];
  if (job?.state === "complete")
    entries.push([
      job.logs.at(-1)![0],
      "Processing time · " + job.elapsed.toFixed(2) + " s",
    ]);
  const visible = entries.filter(([stamp]) => stamp > clear);
  useEffect(() => {
    const el = consoleBox.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [visible.length, open]);
  function begin(input?: File) {
    if (busy || result) return;
    if (input && (input.size > 256 * 1024 * 1024 || !input.size)) {
      setError("Choose a nonempty video up to 256 MiB.");
      return;
    }
    if (!online) {
      setError("Studio is offline. Check the local service.");
      return;
    }
    if (id) request("jobs/" + id, { method: "DELETE" }).catch(() => {});
    notify("");
    setName(input?.name ?? "Sample video.mp4");
    setError("");
    setId("");
    setJob(undefined);
    setTime(0);
    setCancel(false);
    setUpload(0);
    tap();
    setLogs((a) => [
      ...a.slice(-50),
      [seconds(), input ? "Uploading video" : "Opening sample clip"],
    ]);
    const xhr = new XMLHttpRequest();
    xhr.timeout = 190000;
    uploading.current = xhr;
    xhr.open("POST", "/api/jobs" + (input ? "" : "?sample=true"));
    xhr.setRequestHeader("X-Studio", "1");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setUpload(e.loaded / e.total);
    };
    xhr.onloadend = () => {
      if (uploading.current !== xhr) return;
      uploading.current = null;
      setUpload(undefined);
      if (xhr.status === 200) {
        try {
          const { id } = JSON.parse(xhr.responseText);
          if (!id) throw new Error();
          setId(id);
        } catch {
          setError("Invalid upload response. Check the Studio server.");
        }
      } else {
        let reason = "Upload failed. Check your connection and retry.";
        try {
          reason = JSON.parse(xhr.responseText).detail || reason;
        } catch {}
        setError(reason);
      }
    };
    xhr.send(input ?? null);
  }
  function reset() {
    if (id) request("jobs/" + id, { method: "DELETE" }).catch(() => {});
    setId("");
    setResult(undefined);
    setError("");
    setJob(undefined);
    setName("");
    setTime(0);
    setExpired(false);
    expand(false);
    show(null);
    setClear(0);
    setLogs([[seconds(), "Ready for video input"]]);
  }
  async function stop() {
    if (uploading.current) {
      const xhr = uploading.current;
      uploading.current = null;
      xhr.abort();
      setUpload(undefined);
      reset();
      return;
    }
    setCancel(true);
    try {
      await request("jobs/" + id, { method: "DELETE" });
    } catch {
      setCancel(false);
      notify("Unable to cancel. Check the server.");
    }
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      notify("Copied to clipboard");
      tap();
    } catch {
      notify("Clipboard access blocked. Select the text to copy.");
    }
  }
  const toggleFull = () => {
    tap();
    expand(!expanded);
  };
  const models = (
    <>
      <MenuItem
        onClick={() => {
          setMenu(null);
          show(null);
        }}
      >
        <Layers />
        Visema-1 <em>Beta</em>
        <span className="grow" />
        <Check />
      </MenuItem>
      <MenuItem disabled>
        <Layers />
        Visema-LTS <span className="grow" />
        <small>Coming soon</small>
      </MenuItem>
    </>
  );
  const modelButton = (
    <Button
      className="model"
      aria-haspopup="menu"
      aria-label="Select model, Visema-1 Beta"
      onClick={(e) => (mobile ? show("model") : setMenu(e.currentTarget))}
    >
      <Layers size={18} />
      Visema-1 <em>Beta</em>
      <ChevronDown size={16} />
    </Button>
  );
  const leftTop = (
    <>
      <Video />
      {name && !error ? (
        <span className="filename">{name}</span>
      ) : (
        "Video input"
      )}
      <div className="grow" />
      {result && (
        <Button className="replace" onClick={() => show("reset")}>
          New video
        </Button>
      )}
      {!result && (
        <Tool
          label={expanded ? "Exit expanded view" : "Expand workspace"}
          onClick={toggleFull}
        >
          {expanded ? <Minimize2 /> : <Maximize2 />}
        </Tool>
      )}
    </>
  );
  const stage =
    upload !== undefined
      ? "Uploading video"
      : cancel
        ? "Cancelling…"
        : (job?.stage ?? "Opening video");
  const progress = job?.total
    ? Math.round(
        ((job.tracked * 0.25 + job.processed * 0.75) / job.total) * 100,
      )
    : 0;
  const ready = (
    <div className="intro">
      <Study />
      <h1>{drag ? "Release to upload" : "Drop a video here"}</h1>
      <p>Transcribe speech from lip movements, even without audio.</p>
      <div className="actions">
        <Button
          variant="contained"
          className="primary"
          startIcon={<ArrowUpFromLine />}
          disabled={!online}
          onClick={() => file.current?.click()}
        >
          Upload video
        </Button>
        {health?.sample && (
          <Button
            className="sample"
            variant="outlined"
            disabled={!online}
            onClick={() => begin()}
            startIcon={<Play />}
          >
            Try sample
          </Button>
        )}
      </div>
      <div className="limits">
        MP4, MOV, WebM, AVI <b>·</b> Up to 256 MiB <b>·</b> 5 min max
      </div>
    </div>
  );
  return (
    <div className={"app" + (open ? "" : " collapsed")}>
      <header>
        <div className="brand">
          <img src="/mark.svg" alt="" />
          Visema Studio
        </div>
        <span className="divide" />
        {modelButton}
        <Menu
          open={!!modelMenu}
          anchorEl={modelMenu}
          onClose={() => setMenu(null)}
          className="modelList"
        >
          {models}
        </Menu>
        <span className="grow" />
        <div className={"system" + (online ? "" : " offline")} role="status">
          <i />
          {offline
            ? "Offline"
            : !health
              ? "Connecting"
              : online
                ? "System online"
                : "Setup required"}
        </div>
        <span className="divide" />
        <div className="utilities">
          <Tool label="Help" onClick={() => show("help")}>
            <CircleHelp />
          </Tool>
          <Tool label="Settings" onClick={() => show("settings")}>
            <Settings2 />
          </Tool>
        </div>
      </header>
      <main>
        <section
          className={
            "stage panel" +
            (drag ? " drag" : "") +
            (expanded ? " expanded" : "")
          }
          aria-label="Video input"
          onDragOver={(e) => {
            e.preventDefault();
            if (!busy && !result) setDrag(true);
          }}
          onDragLeave={(e) => {
            if (
              !(e.relatedTarget instanceof Node) ||
              !e.currentTarget.contains(e.relatedTarget)
            )
              setDrag(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (e.dataTransfer.files.length) begin(e.dataTransfer.files[0]);
          }}
        >
          <input
            ref={file}
            type="file"
            hidden
            accept="video/*,.mkv,.avi,.mov,.webm"
            aria-label="Choose video file"
            onChange={(e) => {
              if (e.target.files?.[0]) begin(e.target.files[0]);
              e.target.value = "";
            }}
          />
          <div className="bar stageHead">{leftTop}</div>
          {error || expired ? (
            <div className="empty" role="alert">
              <CircleAlert />
              <h2>{expired ? "Preview expired" : "Couldn’t process video"}</h2>
              <p>
                {expired
                  ? "Export the transcript or upload another video."
                  : error}
              </p>
              <Button variant="contained" onClick={reset}>
                Back to upload
              </Button>
            </div>
          ) : result ? (
            <Player
              {...{
                video,
                result,
                time,
                setTime,
                active,
                mask,
                setMask,
                cc,
                setCC,
              }}
              src={"/api/jobs/" + id + "/video"}
              full={expanded}
              expand={toggleFull}
            />
          ) : busy ? (
            <div className="progress">
              {job?.preview ? (
                <div className="scan">
                  <video
                    src={"/api/jobs/" + id + "/video"}
                    muted
                    playsInline
                    preload="auto"
                  />
                  {!cancel && <i />}
                </div>
              ) : (
                <Study />
              )}
              <div className="progressInfo">
                <div className="row">
                  <h2 aria-live="polite">{stage}</h2>
                  <span className="grow" />
                  <span className="mono">
                    {upload !== undefined
                      ? Math.floor(upload * 100) + "%"
                      : job?.total
                        ? progress + "%"
                        : ""}
                  </span>
                </div>
                <LinearProgress
                  variant={
                    job?.total || upload ? "determinate" : "indeterminate"
                  }
                  value={upload !== undefined ? upload * 100 : progress}
                />
                <div className="row estimates">
                  <span>
                    {job?.total
                      ? job.tracked + " / " + job.total + " tracked frames"
                      : "Preparing input"}
                  </span>
                  <span className="grow" />
                  <span>{clock(job?.elapsed ?? 0)} elapsed</span>
                </div>
                <div className="row">
                  <span>
                    {job?.eta
                      ? "About " + Math.ceil(job.eta) + " s remaining"
                      : cancel
                        ? "Finishing current step"
                        : "Estimating remaining time…"}
                  </span>
                  <span className="grow" />
                  <Button disabled={cancel} onClick={stop}>
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            ready
          )}
        </section>
        <section aria-label="Transcript" className="panel transcript">
          <div className="bar">
            <TextAlignStart />
            Transcript
            <span className="grow" />
            <Tool
              label="Copy transcript"
              disabled={!text}
              onClick={() => copy(text)}
            >
              <Copy />
            </Tool>
            <Tool
              label="Export transcript"
              disabled={!text}
              onClick={() => show("download")}
            >
              <Download />
            </Tool>
          </div>
          {result ? (
            <div ref={transcript} className="cueList">
              {cues.map((c, i) => (
                <button
                  key={i}
                  className={active === i ? "active" : ""}
                  aria-current={active === i ? "true" : undefined}
                  onClick={() => {
                    if (!video.current) return;
                    video.current.currentTime = c.start;
                    setTime(c.start);
                    video.current!.play().catch(() => {});
                  }}
                >
                  <span className="mono">{clock(c.start)}</span>
                  <span>
                    {phrase(c.text)
                      .split(" ")
                      .map((word, index) => (
                        <span
                          key={index}
                          className={
                            i === active &&
                            time >= c.words[index] &&
                            time < (c.words[index + 1] ?? c.end)
                              ? "currentWord"
                              : ""
                          }
                        >
                          {word}{" "}
                        </span>
                      ))}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="empty">
              {busy ? (
                <AudioLines className="pending" />
              ) : (
                <svg
                  viewBox="0 0 80 68"
                  fill="none"
                  aria-hidden="true"
                  className="paper"
                >
                  <path
                    d="M17 12h46a6 6 0 0 1 6 6v33a6 6 0 0 1-6 6H17a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M22 25h36M22 34h27M22 43h17"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M48 44h4l2-6 3 12 3-20 3 17 2-8 2 5h8"
                    stroke="var(--paper)"
                    strokeWidth="7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M48 44h4l2-6 3 12 3-20 3 17 2-8 2 5h8"
                    stroke="var(--gold)"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              <h2>{busy ? "Reading lip movements" : "No transcript yet"}</h2>
              <p>
                {busy
                  ? "Timed captions will appear here when processing finishes."
                  : "Upload a video to see the transcript with synchronized timestamps."}
              </p>
            </div>
          )}
          <div className="tray">
            <span>{text ? text.split(/\s+/).length : 0} words</span>
            <span className="grow" />
            <Toggle checked={scroll} set={setScroll} label="Auto-scroll" />
          </div>
        </section>
        <section className="panel terminal" aria-label="Processing terminal">
          <div className="bar">
            <SquareTerminal />
            Terminal
            <span className="grow" />
            <div className="metrics">
              <span>
                <Cpu />
                CPU{" "}
                <strong>
                  {health && !offline ? health.cpu.toFixed(1) + "%" : "—"}
                </strong>
              </span>
              <span>
                <MemoryStick />
                RAM{" "}
                <strong>
                  {health && !offline ? size(health.memory) : "—"}
                </strong>
              </span>
              {job?.state === "complete" && (
                <span className="elapsed">
                  Elapsed <strong>{job.elapsed.toFixed(2)} s</strong>
                </span>
              )}
              <span>
                <Activity />
                Speed{" "}
                <strong>{job?.speed ? job.speed.toFixed(1) : "—"} fps</strong>
              </span>
            </div>
            <span className="divide" />
            <Tool
              label="Copy logs"
              disabled={!visible.length}
              onClick={() =>
                copy(visible.map(([t, l]) => date(t) + " " + l).join("\n"))
              }
            >
              <Copy />
            </Tool>
            <Tool
              label="Clear logs"
              disabled={!visible.length}
              onClick={() => setClear(seconds())}
            >
              <Trash2 />
            </Tool>
            <Tool
              label={open ? "Collapse terminal" : "Open terminal"}
              onClick={() => terminal(!open)}
            >
              {open ? <ChevronDown /> : <ChevronUp />}
            </Tool>
          </div>
          {open && (
            <div
              className="logs"
              ref={consoleBox}
              role="log"
              aria-live="polite"
            >
              {visible.map(([t, line], i) => {
                const kind = line.startsWith("Processing time")
                  ? "ready"
                  : /failed|missing|No consistent|No readable|unavailable/i.test(
                        line,
                      )
                    ? "error"
                    : /ready/i.test(line)
                      ? "ready"
                      : /Visema|Loading|Decod|Tracking|Lip mask/.test(line)
                        ? "model"
                        : "system";
                return (
                  <div className="log" key={t + "-" + i}>
                    <time>{date(t)}</time>
                    <span className={kind}>[{kind}]</span>
                    <span>{line}</span>
                  </div>
                );
              })}
              <div className="prompt">
                <span>›</span>
                <i />
              </div>
            </div>
          )}
        </section>
      </main>
      <footer>
        <span>Asimov Super Intelligence Lab</span>
        <span className="grow" />
        <button onClick={() => show("privacy")}>
          <ShieldCheck size={15} />
          Local processing
        </button>
      </footer>
      {modal && (
        <Sheet
          title={
            {
              settings: "Settings",
              help: "Using Visema Studio",
              download: "Export transcript",
              reset: "Start a new video?",
              privacy: "Local processing",
              model: "Select model",
            }[modal]
          }
          close={() => show(null)}
        >
          {modal === "model" ? (
            <MenuList>{models}</MenuList>
          ) : modal === "settings" ? (
            <>
              <Toggle label="Show lip mask" checked={mask} set={setMask} />
              <Toggle label="Captions over video" checked={cc} set={setCC} />
              <Toggle
                label="Auto-scroll transcript"
                checked={scroll}
                set={setScroll}
              />
              <Toggle
                label="Haptic feedback"
                checked={feedback}
                set={setFeedback}
              />
              <p>
                Feedback depends on your device. Motion follows your system
                preference.
              </p>
            </>
          ) : modal === "help" ? (
            <>
              {health?.fusion && (
                <p>Research fusion is active. Noncommercial research only.</p>
              )}
              <h3>Choose one visible speaker</h3>
              <p>
                Use a well-lit, front-facing video with a clear view of the
                mouth. Visema reads English speech without listening to the
                audio.
              </p>
              <h3>Review the result</h3>
              <p>
                Click a timestamp to replay a caption. The gold mask follows the
                lips. For silent video the waveform shows lip opening. If a
                soundtrack is present, switch between audio peaks and lip
                motion. Captions are grouped in roughly five-second sections.
                Word highlighting estimates timing from the model.
              </p>
              <p>
                Review the predictions before using them. Similar lip movements
                can represent different words.
              </p>
              <h3>Reading the terminal</h3>
              <p>
                CPU and memory reflect the Studio server process. Speed is the
                average number of decoded frames per second. Time remaining uses
                measured throughput when available.
              </p>
            </>
          ) : modal === "privacy" ? (
            <>
              <p>
                Clips are sent to this Studio server for processing. No external
                transcription service is used. Only upload videos you have
                permission to process.
              </p>
              <p>
                When audio is present, only waveform peaks are extracted for
                display. The model receives video frames only. The original file
                is removed after processing. The muted preview and results
                expire after 30 minutes or when you start a new video.
              </p>
            </>
          ) : modal === "download" ? (
            <>
              <p>{name}</p>
              {(["srt", "txt"] as const).map((f) => (
                <Button
                  variant="outlined"
                  key={f}
                  onClick={() => {
                    save(cues, name, f);
                    show(null);
                    tap();
                  }}
                  startIcon={f === "srt" ? <Subtitles /> : <FileText />}
                >
                  {f === "srt" ? "Subtitles (.srt)" : "Plain text (.txt)"}
                </Button>
              ))}
            </>
          ) : (
            <>
              <p>
                This removes the current video and transcript from Studio.
                Export the transcript first if you need a copy.
              </p>
              <div className="actions">
                <Button onClick={() => show(null)}>Keep video</Button>
                <Button variant="contained" onClick={reset}>
                  New video
                </Button>
              </div>
            </>
          )}
        </Sheet>
      )}
      <Snackbar
        open={!!toast}
        message={toast}
        autoHideDuration={2500}
        onClose={() => notify("")}
      />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <App />
  </ThemeProvider>,
);

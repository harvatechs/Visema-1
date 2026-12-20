import { useEffect, useRef, useState, type RefObject } from "react";
import {
  IconButton,
  Tooltip,
  Switch,
  SwipeableDrawer,
  useMediaQuery,
  Dialog,
} from "@mui/material";
import {
  ChevronsUpDown,
  Play,
  Pause,
  Maximize,
  Minimize,
  Captions,
  ScanFace,
  X,
  VolumeX,
  AudioLines,
  RotateCcw,
} from "lucide-react";
import { clock, phrase, tap, type Result } from "./data";
import type { ReactNode } from "react";

export function Tool({
  label,
  onClick,
  children,
  disabled = false,
  selected,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  selected?: boolean;
}) {
  const control = (
    <IconButton
      aria-label={label}
      disabled={disabled}
      aria-pressed={selected}
      onClick={onClick}
    >
      {children}
    </IconButton>
  );
  return disabled ? (
    control
  ) : (
    <Tooltip title={label} arrow>
      {control}
    </Tooltip>
  );
}
export function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const mobile = useMediaQuery("(max-width:720px)");
  const reduced = useMediaQuery("(prefers-reduced-motion:reduce)");
  const duration = reduced ? 0 : 260;
  const content = (
    <div className="sheet">
      <div className="sheetHead">
        <h2 id="sheetTitle">{title}</h2>
        <Tool label="Close" onClick={close}>
          <X />
        </Tool>
      </div>
      {children}
    </div>
  );
  const [open, setOpen] = useState(true);
  function dismiss() {
    tap();
    setOpen(false);
    setTimeout(close, duration);
  }
  if (mobile)
    return (
      <SwipeableDrawer
        open={open}
        onOpen={() => setOpen(true)}
        onClose={dismiss}
        anchor="bottom"
        disableSwipeToOpen
        transitionDuration={duration}
        slotProps={{
          paper: { role: "dialog", "aria-labelledby": "sheetTitle" },
        }}
      >
        <div className="grip" />
        {content}
      </SwipeableDrawer>
    );
  return (
    <Dialog
      open={open}
      transitionDuration={duration}
      onClose={dismiss}
      aria-labelledby="sheetTitle"
      fullWidth
      maxWidth="xs"
    >
      {content}
    </Dialog>
  );
}
export function Toggle({
  checked,
  set,
  label,
}: {
  checked: boolean;
  set: (x: boolean) => void;
  label: string;
}) {
  return (
    <label className="toggle">
      {label}
      <Switch
        size="small"
        checked={checked}
        onChange={(_, v) => {
          set(v);
          tap();
        }}
      />
    </label>
  );
}

export function Player({
  src,
  result,
  video,
  time,
  setTime,
  active,
  mask,
  setMask,
  cc,
  setCC,
  expand,
  full,
}: {
  src: string;
  result: Result;
  video: RefObject<HTMLVideoElement | null>;
  time: number;
  setTime: (t: number) => void;
  active: number;
  mask: boolean;
  setMask: (b: boolean) => void;
  cc: boolean;
  setCC: (b: boolean) => void;
  expand: () => void;
  full: boolean;
}) {
  const [playing, setPlaying] = useState(false),
    [error, setError] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dur = result.wave.length / result.fps;
  const toggle = () => {
    const el = video.current!;
    if (el.paused) el.play().catch(() => setError(true));
    else el.pause();
  };
  useEffect(() => {
    const el = video.current!,
      c = canvas.current!,
      ctx = c.getContext("2d")!;
    let frame = 0;
    function paint() {
      const t = el.currentTime;
      setTime(t);
      const w = c.clientWidth,
        h = c.clientHeight,
        ratio = Math.min(w / (el.videoWidth || 1), h / (el.videoHeight || 1));
      const vw = ratio * el.videoWidth,
        vh = ratio * el.videoHeight;
      const dpr = window.devicePixelRatio || 1;
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const pts =
        result.masks[
          Math.min(result.masks.length - 1, Math.floor(t * result.fps))
        ];
      if (pts && mask) {
        ctx.translate((w - vw) / 2, (h - vh) / 2);
        ctx.beginPath();
        for (let k = 0; k < 2; k++) {
          pts
            .slice(k * 20, k * 20 + 20)
            .forEach(([x, y], i) =>
              i ? ctx.lineTo(x * vw, y * vh) : ctx.moveTo(x * vw, y * vh),
            );
          ctx.closePath();
        }
        const gold = getComputedStyle(c).getPropertyValue("--gold").trim();
        ctx.strokeStyle = gold;
        ctx.lineWidth = 1.5;
        ctx.fillStyle = gold;
        ctx.globalAlpha = 0.29;
        ctx.fill("evenodd");
        ctx.globalAlpha = 1;
        ctx.stroke();
        for (const [x, y] of pts.slice(0, 20)) {
          ctx.beginPath();
          ctx.arc(x * vw, y * vh, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    function tick() {
      paint();
      if (!el.paused) frame = requestAnimationFrame(tick);
    }
    function start() {
      cancelAnimationFrame(frame);
      tick();
    }
    const resize = new ResizeObserver(paint);
    resize.observe(c);
    for (const event of ["play", "pause", "seeked", "loadeddata", "ended"])
      el.addEventListener(event, start);
    start();
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      for (const event of ["play", "pause", "seeked", "loadeddata", "ended"])
        el.removeEventListener(event, start);
    };
  }, [result, mask, video, setTime]);
  const [audio, setAudio] = useState(result.audio.length > 0);
  const [bars, setBars] = useState<number[]>([]);
  useEffect(() => {
    const source = audio ? result.audio : result.wave,
      peak = Math.max(0.05, ...source),
      n = 200;
    setBars(
      Array.from(
        { length: n },
        (_, i) =>
          Math.max(
            ...source.slice(
              Math.floor((i * source.length) / n),
              Math.ceil(((i + 1) * source.length) / n),
            ),
          ) / peak,
      ),
    );
  }, [result, audio]);
  return (
    <div className="player">
      <div className="film" onClick={toggle}>
        <video
          playsInline
          muted
          preload="auto"
          ref={video}
          src={src}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setError(true)}
        />
        <canvas ref={canvas} aria-hidden="true" />
        {error ? (
          <p role="alert">
            Playback unavailable. Reopen the clip in an H.264 browser.
          </p>
        ) : (
          cc &&
          result.captions[active] && (
            <p className="subtitle">{phrase(result.captions[active].text)}</p>
          )
        )}
      </div>
      <div className="transport">
        <div className="row">
          <Tool label={playing ? "Pause" : "Play"} onClick={toggle}>
            {playing ? (
              <Pause />
            ) : time >= dur - 0.01 ? (
              <RotateCcw />
            ) : (
              <Play fill="currentColor" />
            )}
          </Tool>
          <span className="mono">
            {clock(time)} <span className="muted"> / {clock(dur)}</span>
          </span>
          <div className="grow" />
          <span className="muted mute">
            <VolumeX size={17} />
            Muted
          </span>
          <Tool label="Lip mask" selected={mask} onClick={() => setMask(!mask)}>
            <ScanFace />
          </Tool>
          <Tool label="Captions" selected={cc} onClick={() => setCC(!cc)}>
            <Captions />
          </Tool>
          <Tool
            label={full ? "Exit expanded view" : "Expand video"}
            onClick={expand}
          >
            {full ? <Minimize /> : <Maximize />}
          </Tool>
        </div>
        <div className="wave">
          {result.audio.length ? (
            <button
              className="waveSwitch"
              title="Switch waveform"
              onClick={() => setAudio(!audio)}
            >
              <AudioLines size={16} />
              {audio ? "Audio" : "Lip motion"}
              <ChevronsUpDown size={14} />
            </button>
          ) : (
            <span>
              <AudioLines size={16} />
              Lip motion
            </span>
          )}
          <div className="bars">
            {bars.map((h, i) => (
              <b
                key={i}
                className={i / bars.length < time / dur ? "past" : ""}
                style={{ height: 4 + h * 94 + "%" }}
              />
            ))}
            <i style={{ left: (100 * time) / dur + "%" }} />
            <input
              aria-label="Seek through video"
              type="range"
              value={time}
              min={0}
              max={dur}
              step="0.01"
              onChange={(e) => {
                video.current!.currentTime = Number(e.target.value);
                setTime(Number(e.target.value));
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

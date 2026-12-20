export type Log = [number, string];
export type Health = {
  fusion: boolean;
  start: number;
  ready: boolean;
  loaded: boolean;
  cpu: number;
  memory: number;
  sample: boolean;
  total: number;
  threads: number;
};
export type Job = {
  state: "running" | "complete" | "error" | "cancelled";
  stage: string;
  logs: Log[];
  tracked: number;
  total: number;
  processed: number;
  speed: number;
  elapsed: number;
  eta?: number;
  remaining?: number;
  preview: boolean;
  error?: string;
};
export type Point = [number, number];
export type Cue = { start: number; end: number; text: string; words: number[] };
export type Result = {
  captions: Cue[];
  masks: (Point[] | null)[];
  audio: number[];
  wave: number[];
  fps: number;
};
export const clock = (seconds: number) => {
  const t = Math.max(0, Math.floor(seconds || 0));
  return (
    String(Math.floor(t / 60)).padStart(2, "0") +
    ":" +
    String(t % 60).padStart(2, "0")
  );
};
export const phrase = (s: string) =>
  s.charAt(0) + s.slice(1).toLowerCase().replace(/\bi\b/g, "I");
export const request = async <T>(
  url: string,
  init?: RequestInit,
): Promise<T> => {
  const res = await fetch("/api/" + url, {
    ...init,
    headers: { "X-Studio": "1" },
  });
  if (!res.ok)
    throw new Error(
      (await res.json().catch(() => null))?.detail ||
        "Studio is unavailable. Check the server and retry.",
    );
  return res.json();
};
export const tap = (ms = 10) => {
  try {
    if (localStorage.getItem("feedback") !== "false") navigator.vibrate?.(ms);
  } catch {
    /* Optional on supported devices */
  }
};
export function save(cues: Cue[], name: string, format: "srt" | "txt") {
  const stamp = (t: number) =>
    "00:" +
    clock(t) +
    "," +
    String(Math.round(t * 1000) % 1000).padStart(3, "0");
  const body = cues
    .map((c, i) =>
      format === "txt"
        ? phrase(c.text)
        : [
            i + 1,
            stamp(c.start) + " --> " + stamp(c.end),
            phrase(c.text) + "\n",
          ].join("\n"),
    )
    .join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([body], { type: "text/plain;charset=utf-8" }),
  );
  link.download = name.replace(/\.[^.]+$/, "") + "." + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

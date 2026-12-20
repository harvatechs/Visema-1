import { useEffect, useRef } from "react";

// Parametric vermilion surfaces in a calibrated polar field, drawn once per mount.
export function Study() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current!.getContext("2d")!;
    c.setTransform(2, 0, 0, 2, 820, 250);
    c.clearRect(-410, -125, 820, 250);
    let seed = 715;
    const rand = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const pi = Math.PI,
      tau = pi * 2,
      cos = Math.cos,
      sin = Math.sin;
    const ink = getComputedStyle(canvas.current!)
      .getPropertyValue("--gold")
      .trim();
    c.fillStyle = c.strokeStyle = ink;
    const stroke = (pts: number[][], a: number, w = 0.75) => {
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.lineWidth = w;
      c.globalAlpha = a;
      c.stroke();
    };
    const dot = (x: number, y: number, r: number, a: number) => {
      c.globalAlpha = a;
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fill();
    };
    const circle = (r: number, a: number, s = 0, e = tau, w = 0.6) => {
      c.globalAlpha = a;
      c.lineWidth = w;
      c.beginPath();
      c.arc(0, 0, r, s, e);
      c.stroke();
    };
    const star = (x: number, y: number, s: number) => {
      c.globalAlpha = 0.96;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? s * 0.19 : s;
        c.lineTo(x + r * cos((i * pi) / 4) * 0.72, y + r * sin((i * pi) / 4));
      }
      c.fill();
    };
    // Index marks and construction lines
    for (const r of [68, 89, 94, 110]) circle(r, 0.32);
    c.setLineDash([2, 5]);
    circle(80, 0.54);
    circle(116, 0.4);
    stroke(
      [
        [0, -123],
        [0, 123],
      ],
      0.55,
    );
    c.setLineDash([]);
    for (let i = 0; i < 120; i++) {
      const a = (i * tau) / 120;
      const r = i % 10 ? (i % 5 ? 96 : 98) : 102;
      stroke(
        [
          [92 * cos(a), 92 * sin(a)],
          [r * cos(a), r * sin(a)],
        ],
        i % 5 ? 0.34 : 0.7,
        i % 10 ? 0.65 : 1,
      );
    }
    stroke(
      [
        [-138, 77],
        [0, -113],
        [138, 77],
        [-138, 77],
      ],
      0.56,
    );
    stroke(
      [
        [-100, -55],
        [0, 111],
        [100, -55],
        [-100, -55],
      ],
      0.34,
    );
    for (let side of [-1, 1]) {
      stroke(
        [
          [side * 222, 0],
          [side * 55, -71],
          [side * 55, 71],
          [side * 222, 0],
        ],
        0.28,
      );
      stroke(
        [
          [side * 110, -89],
          [side * 110, 89],
        ],
        0.17,
      );
      stroke(
        [
          [side * 152, -44],
          [side * 152, 44],
        ],
        0.25,
      );
      stroke(
        [
          [0, 0],
          [side * 372, 0],
        ],
        0.24,
      );
      for (let x = 130; x < 390; x += 3.25) {
        const u = (x - 130) / 260;
        const h =
          1 +
          Math.pow(1 - u, 1.45) *
            (4 + (10 + 27 * rand()) * Math.pow(0.5 + 0.5 * cos(x / 12), 2));
        stroke(
          [
            [side * x, -h],
            [side * x, h],
          ],
          (0.24 + rand() * 0.46) * (1 - u),
          1,
        );
      }
      for (let i = 0; i < 560; i++) {
        const x = rand() * 360,
          y = (rand() - 0.5) * 228;
        dot(side * x, y, 0.18 + rand() * 0.7, rand() * 0.74 * (1 - x / 360));
      }
      for (const [x, y] of [
        [55, 71],
        [55, -71],
        [110, 0],
        [138, 77],
        [100, -55],
        [152, 0],
        [222, 0],
      ])
        dot(x * side, y, 1.65, 0.95);
      star(side * 152, 0, 7);
    }
    star(0, -112, 9);
    star(0, 110, 7);
    // A projected grid bends with the two lips. The upper edge has a double peak.
    function surface(t: number, v: number, top: boolean) {
      const a = Math.abs(t),
        f = Math.max(0, 1 - a * a);
      const peak = Math.exp(-(((a - 0.265) / 0.2) ** 2));
      const edge = top ? -(36 + 17 * peak - 4 * a) * f ** 1.23 : 53 * f ** 1.63;
      const seam = top
        ? (-8 + 5 * cos(a * 8) - 3 * a) * f
        : 12 * f ** 1.8 - 2 * a;
      const bulge = sin(v * pi) * f;
      return [
        t * (123 + bulge * 12),
        edge * (1 - v) + seam * v + (top ? -5 : 6) * bulge + 4 * a,
      ];
    }
    for (let top of [true, false]) {
      const shape = Array.from({ length: 241 }, (_, i) =>
        surface(i / 120 - 1, 0, top),
      );
      const seam = Array.from({ length: 241 }, (_, i) =>
        surface(1 - i / 120, 1, top),
      );
      c.beginPath();
      [...shape, ...seam].forEach(([x, y]) => c.lineTo(x, y));
      c.closePath();
      c.fillStyle = "#211a12";
      c.globalAlpha = 0.98;
      c.fill();
      c.fillStyle = ink;
      for (let j = 0; j <= 22; j++) {
        const p = Array.from({ length: 181 }, (_, i) =>
          surface(i / 90 - 1, j / 22, top),
        );
        stroke(p, j === 0 || j === 22 ? 0.92 : 0.28, j === 0 ? 0.95 : 0.46);
      }
      for (let j = -40; j <= 40; j++) {
        const p = Array.from({ length: 23 }, (_, i) =>
          surface(j / 40, i / 22, top),
        );
        stroke(p, 0.37, 0.46);
        for (let i = 0; i < p.length; i++) {
          const [x, y] = p[i];
          dot(x, y, 0.46 + rand() * 0.48, 0.4 + rand() * 0.6);
        }
      }
      for (let i = 0; i < 13300; i++) {
        const t = rand() * 2 - 1,
          v = rand(),
          [x, y] = surface(t, v, top);
        const light =
          0.18 +
          0.72 *
            Math.exp(-(((v - (top ? 0.28 : 0.64)) / 0.23) ** 2)) *
            (1 - 0.5 * Math.abs(t));
        const bright = rand() < 0.24;
        c.fillStyle = bright ? "#fff1c9" : ink;
        dot(
          x + rand() - 0.5,
          y + rand() - 0.5,
          rand() * 0.7 + 0.12,
          rand() * light,
        );
      }
      c.fillStyle = ink;
      for (let i = 0; i < 900; i++) {
        const t = rand() * 2 - 1,
          [x, y] = surface(t, 0, top);
        dot(
          x + (rand() - 0.5) * 10,
          y + (top ? -1 : 1) * rand() ** 3 * 20,
          0.2 + rand() * 0.65,
          rand() * 0.58,
        );
      }
    }
    c.globalAlpha = 1;
  }, []);
  return (
    <canvas
      className="study"
      ref={canvas}
      width="1640"
      height="500"
      aria-hidden="true"
    />
  );
}

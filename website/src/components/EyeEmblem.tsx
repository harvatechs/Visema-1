import { useEffect, useState } from 'react';

export function EyeEmblem() {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    const handleMove = (event: PointerEvent) => {
      const nx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      setOffset({
        x: Math.max(-2.6, Math.min(2.6, nx * 2.2)),
        y: Math.max(-1.8, Math.min(1.8, ny * 1.5)),
      });
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  return (
    <div className="eye-stage">
      <div className="eye-frame">
        <svg
          className="eye-svg"
          viewBox="-14 -14 80 76"
          role="img"
          aria-label="Visema-1 triangular eye emblem"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            className="eye-ring-outer"
            cx="26"
            cy="27"
            r="35"
            strokeWidth="0.45"
          />
          <circle
            cx="26"
            cy="27"
            r="30.5"
            stroke="rgba(243, 196, 116, 0.14)"
            strokeWidth="0.4"
          />

          <g
            stroke="#f3c474"
            strokeWidth="1.65"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d="M26 3 50 44H2Z M9 40H43 M26 12 17 27 M26 12 35 27" />
            <path
              d="M10 32Q26 15 42 32Q26 46 10 32Z"
              fill="#0c100e"
            />
            <g
              className="eye-pupil"
              style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
            >
              <circle cx="26" cy="31.4" r="6.5" stroke="#3ee6a8" strokeWidth="1.15" />
              <circle cx="26" cy="31.4" r="3.1" fill="#f3c474" stroke="none" />
              <circle cx="27.2" cy="30.2" r="0.95" fill="#070908" stroke="none" />
            </g>
            <path d="M26 17V21 M20 19l1.6 3 M32 19l-1.6 3" strokeWidth="1.1" />
          </g>

          {/* Subtle discrete token squares referencing the banner motif */}
          <rect x="44" y="4" width="2.4" height="2.4" fill="#3ee6a8" fillOpacity="0.8" />
          <rect x="48" y="4" width="2.4" height="2.4" fill="#f3c474" fillOpacity="0.55" />
          <rect x="44" y="8" width="2.4" height="2.4" fill="#f3c474" fillOpacity="0.35" />
          <rect x="48" y="8" width="2.4" height="2.4" fill="#c93b63" fillOpacity="0.55" />
        </svg>
      </div>
      <p className="eye-caption">88x88 grayscale mouth ROI · zero audio decoded</p>
    </div>
  );
}

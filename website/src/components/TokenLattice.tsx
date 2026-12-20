import { useEffect, useRef } from 'react';

const GLYPHS = [
  '0',
  '1',
  '25',
  '88',
  '96',
  '768',
  'CTC',
  'ATT',
  'ROI',
  '5048',
  '0.9',
  '0.1',
  '■',
  '□',
  '▲',
];

export function TokenLattice() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let columns = 0;
    let drops: number[] = [];
    let speeds: number[] = [];
    let hues: ('mint' | 'brass' | 'crimson')[] = [];
    let rafId = 0;
    const colWidth = 38;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      columns = Math.ceil(width / colWidth);
      drops = Array.from({ length: columns }, (_, i) => (i * 7 + Math.random() * 24) % Math.max(12, height / 22));
      speeds = Array.from({ length: columns }, () => 0.045 + Math.random() * 0.09);
      hues = Array.from({ length: columns }, (_, i) => {
        if (i % 13 === 0) return 'crimson';
        if (i % 4 === 0) return 'brass';
        return 'mint';
      });
    };

    const colorFor = (hue: 'mint' | 'brass' | 'crimson', alpha: number) => {
      if (hue === 'brass') return `rgba(243, 196, 116, ${alpha})`;
      if (hue === 'crimson') return `rgba(201, 59, 99, ${alpha})`;
      return `rgba(62, 230, 168, ${alpha})`;
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.font = '400 11px "IBM Plex Mono", ui-monospace, monospace';
      for (let i = 0; i < columns; i++) {
        if (i % 2 === 1) continue;
        const x = i * colWidth + 10;
        const maxRows = Math.floor(height / 28);
        for (let r = 0; r < maxRows; r++) {
          if ((i + r * 3) % 5 !== 0) continue;
          const glyph = GLYPHS[(i * 3 + r * 7) % GLYPHS.length];
          const alpha = 0.045 + ((i + r) % 4) * 0.025;
          ctx.fillStyle = colorFor(hues[i], alpha);
          ctx.fillText(glyph, x, r * 28 + 20);
        }
      }
    };

    const drawFrame = () => {
      ctx.fillStyle = 'rgba(7, 9, 8, 0.14)';
      ctx.fillRect(0, 0, width, height);
      ctx.font = '400 11px "IBM Plex Mono", ui-monospace, monospace';

      for (let i = 0; i < columns; i++) {
        // Leave calm breathing room behind text column on wider screens
        const densitySkip = width > 900 && i < columns * 0.42 ? i % 3 !== 0 : i % 2 === 1;
        if (densitySkip) continue;

        const x = i * colWidth + 10;
        const y = drops[i] * 24;
        const glyph = GLYPHS[Math.floor((drops[i] * 3 + i * 5) % GLYPHS.length)];
        const isSquare = glyph === '■' || glyph === '□';

        if (isSquare) {
          ctx.fillStyle = colorFor(hues[i], hues[i] === 'mint' ? 0.24 : 0.18);
          ctx.fillRect(x, y - 8, 6, 6);
        } else {
          ctx.fillStyle = colorFor(hues[i], hues[i] === 'mint' ? 0.22 : 0.16);
          ctx.fillText(glyph, x, y);
        }

        drops[i] += speeds[i];
        if (y > height + 40 && Math.random() > 0.96) {
          drops[i] = -Math.random() * 8;
        }
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    resize();
    if (reduceMotion) {
      drawStatic();
    } else {
      ctx.clearRect(0, 0, width, height);
      rafId = window.requestAnimationFrame(drawFrame);
    }

    const onResize = () => {
      resize();
      if (reduceMotion) drawStatic();
    };

    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />;
}

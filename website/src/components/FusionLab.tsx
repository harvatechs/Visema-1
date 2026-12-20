import { useState } from 'react';

interface CandidateDemo {
  id: string;
  hypothesis: string;
  primaryLogP: number;
  secondaryLogP: number;
}

const DEMO_CANDIDATES: CandidateDemo[] = [
  { id: 'a', hypothesis: 'READ THE SILENT FRAME', primaryLogP: -0.42, secondaryLogP: -0.78 },
  { id: 'b', hypothesis: 'LEAD THE SILENT FRAME', primaryLogP: -0.61, secondaryLogP: -0.34 },
  { id: 'c', hypothesis: 'READ THIS SILENT NAME', primaryLogP: -0.94, secondaryLogP: -0.89 },
];

export function FusionLab() {
  const [alpha, setAlpha] = useState(0.5);

  const scored = DEMO_CANDIDATES.map((item) => {
    const combined = (1 - alpha) * item.primaryLogP + alpha * item.secondaryLogP;
    return { ...item, combined };
  });

  const bestScore = Math.max(...scored.map((c) => c.combined));
  const minBound = -1.2;

  return (
    <div className="fusion-layout">
      <div className="fusion-controls">
        <div className="slider-header">
          <label htmlFor="fusion-alpha" className="slider-label">
            Secondary decoder weight (alpha)
          </label>
          <span className="slider-value">{alpha.toFixed(2)}</span>
        </div>

        <input
          id="fusion-alpha"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={alpha}
          onChange={(e) => setAlpha(Number(e.target.value))}
          className="fusion-slider"
        />

        <div className="fusion-weights">
          <span>Primary: {(1 - alpha).toFixed(2)}</span>
          <span>Secondary: {alpha.toFixed(2)}</span>
        </div>

        <div className="fusion-formula">
          score(y) = (1 - {alpha.toFixed(2)}) * primary(y) + {alpha.toFixed(2)} * secondary(y)
        </div>

        <p className="fusion-note">
          Interactive formula visualizer showing how <code>visema.fusion.Fusion</code> combines mean
          token log probabilities across two checkpoints or a custom decoder plugin (
          <code>VISEMA_PLUGIN</code>). The log-prob values shown here are illustrative inputs to
          demonstrate ranking shifts, not published model benchmark scores.
        </p>
      </div>

      <div className="fusion-candidates" aria-live="polite">
        {scored.map((item) => {
          const isWinner = Math.abs(item.combined - bestScore) < 1e-9;
          const pct = Math.max(8, Math.min(100, ((item.combined - minBound) / (0 - minBound)) * 100));
          return (
            <div
              key={item.id}
              className={`candidate-row ${isWinner ? 'is-winner' : ''}`}
            >
              <div className="candidate-head">
                <span className="candidate-text">{item.hypothesis}</span>
                {isWinner && <span className="candidate-badge">Selected</span>}
              </div>

              <div className="candidate-meta">
                <span>Primary {item.primaryLogP.toFixed(2)}</span>
                <span>Secondary {item.secondaryLogP.toFixed(2)}</span>
                <span>Fused {item.combined.toFixed(3)}</span>
              </div>

              <div className="candidate-bar-track" aria-hidden="true">
                <div className="candidate-bar-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { PIPELINE_STAGES } from '../content/model';

export function PipelineExplorer() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = PIPELINE_STAGES[activeIndex];

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveIndex((index + 1) % PIPELINE_STAGES.length);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveIndex((index - 1 + PIPELINE_STAGES.length) % PIPELINE_STAGES.length);
    }
  };

  return (
    <div>
      <div className="pipeline-shell">
        <div
          className="pipeline-rail"
          role="tablist"
          aria-label="Visema-1 pipeline stages"
        >
          {PIPELINE_STAGES.map((stage, index) => {
            const selected = index === activeIndex;
            return (
              <button
                key={stage.id}
                type="button"
                role="tab"
                id={`stage-tab-${stage.id}`}
                aria-selected={selected}
                aria-controls={`stage-panel-${stage.id}`}
                tabIndex={selected ? 0 : -1}
                className="pipeline-tab"
                onClick={() => setActiveIndex(index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
              >
                <span className="pipeline-step">{stage.step}</span>
                <span>
                  <span className="pipeline-tab-name">{stage.label}</span>
                  <span className="pipeline-tab-shape">{stage.outputShape}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`stage-panel-${active.id}`}
          aria-labelledby={`stage-tab-${active.id}`}
          className="pipeline-detail"
        >
          <div className="pipeline-detail-top">
            <h3>{active.label}</h3>
            <p className="pipeline-module">{active.module}</p>
            <p className="pipeline-summary">{active.summary}</p>
          </div>

          <div>
            <div className="tensor-flow" aria-label="Tensor shape transformation">
              <span className="tensor-node">{active.inputShape}</span>
              <span className="tensor-arrow" aria-hidden="true">
                /
              </span>
              <span className="tensor-node-out">{active.outputShape}</span>
            </div>

            <dl className="spec-grid">
              {active.specs.map((spec) => (
                <div key={spec.key}>
                  <dt className="spec-key">{spec.key}</dt>
                  <dd className="spec-value">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <div className="pipeline-loss-bar">
        <span className="loss-label">Joint training objective (label smoothing 0.1, ignore_id=-1)</span>
        <span className="loss-eq">L = 0.1 * L_CTC + 0.9 * L_Attention</span>
      </div>
    </div>
  );
}

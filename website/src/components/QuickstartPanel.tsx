import { useState } from 'react';
import { QUICKSTART_TABS } from '../content/model';
import { CopyButton } from './CopyButton';

export function QuickstartPanel() {
  const [activeId, setActiveId] = useState(QUICKSTART_TABS[0].id);
  const current = QUICKSTART_TABS.find((tab) => tab.id === activeId) ?? QUICKSTART_TABS[0];

  return (
    <div>
      <div className="tab-bar" role="tablist" aria-label="Quickstart options">
        {QUICKSTART_TABS.map((tab) => {
          const selected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`qs-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`qs-panel-${tab.id}`}
              className="tab-btn"
              onClick={() => setActiveId(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`qs-panel-${current.id}`}
        aria-labelledby={`qs-tab-${current.id}`}
      >
        <p className="quickstart-caption">{current.caption}</p>

        <div className="code-panel">
          <div className="code-panel-bar">
            <span>{current.language}</span>
            <CopyButton value={current.code} label="Copy commands" />
          </div>
          <pre>
            <code>{current.code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { LINKS, QUICKSTART_TABS } from '../content/model';
import { CopyButton } from './CopyButton';
import { Icon } from './Icon';
import { selectTab } from './tabs';

export function QuickstartPanel() {
  const [index, setIndex] = useState(0);
  const current = QUICKSTART_TABS[index];
  return <>
    <div className="tabs" role="tablist" aria-label="Quickstart options">
      {QUICKSTART_TABS.map((tab, i) =>
        <button key={tab.id} role="tab" id={'qs-' + tab.id} aria-selected={i === index}
          tabIndex={i === index ? 0 : -1} aria-controls="instructions"
          onKeyDown={selectTab} onClick={() => setIndex(i)}>{tab.label}</button>)}
    </div>
    <div id="instructions" tabIndex={0} role="tabpanel" aria-labelledby={'qs-' + current.id}>
      <p>{current.caption}</p>
      {index !== 0 && <div className="code-panel">
        <div><span>{current.language}</span><CopyButton key={index} value={current.code} label="Copy commands" /></div>
        <pre tabIndex={0}><code>{current.code}</code></pre>
      </div>}
      <a className={index === 0 ? 'button primary' : ''} href={LINKS.release}>
        {index === 0 ? 'Get Visema Studio' : 'Download runtime assets'} <Icon name="external" />
      </a>
    </div>
  </>;
}

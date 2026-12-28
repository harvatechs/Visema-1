import { useEffect, useState } from 'react';
import { CopyButton } from './components/CopyButton';
import { FusionLab } from './components/FusionLab';
import { MediaKitPage } from './components/MediaKitPage';
import { PipelineExplorer } from './components/PipelineExplorer';
import { QuickstartPanel } from './components/QuickstartPanel';
import { Sheet } from './components/Sheet';
import { Icon } from './components/Icon';
import { LINKS, MODEL_CARD, RUNTIME_ASSETS, QUICKSTART_TABS } from './content/model';

const MEDIA_KIT_HASH = '#/media-kit';

const navigation = [
  ['studio', 'Studio'], ['pipeline', 'Architecture'], ['fusion', 'Late fusion'],
  ['assets', 'Model card'], ['quickstart', 'Quickstart'], ['roadmap', 'Roadmap']
];
const screenshots = [
  {
    src: './assets/screenshots/studio-home.png',
    title: 'Local Studio Workspace',
    caption: 'Drop a video or load the bundled sample clip with live system metrics and zero cloud uploads.',
  },
  {
    src: './assets/screenshots/studio-processing.png',
    title: 'Frame-by-Frame Processing',
    caption: 'Real-time progress, elapsed timer, ETA, and terminal logs while preparing muted 25 fps input.',
  },
  {
    src: './assets/screenshots/studio-result.png',
    title: 'Lip Landmark Tracking & Transcript',
    caption: 'Overlayed mouth ROI contours, lip-motion waveform, and timestamped subword output.',
  },
  {
    src: './assets/screenshots/studio-playback.png',
    title: 'Synchronized Playback & Captions',
    caption: 'Word-level highlighting aligned with muted video playback and instant copy or SRT export.',
  },
];
const roadmapItems = [
  ['Visema-1 (Public Beta)', 'Released', 'Open-source 250.4M-parameter VSR model, Visema Studio WebUI, and standalone Visema-Studio.exe for research and education.'],
  ['Visema-1.5 (Stable)', 'Upcoming', 'Next-generation stable release targeting 87%–94% accuracy (internal benchmarks) with the complete training dataset.'],
  ['Visema-Live', 'In Development', 'Real-time, absolute-latency visual speech recognition model engineered for live captioning and streaming edge inference.'],
  ['VisemaWare', 'In Development', 'Open hardware specs wearable designed to help people with hearing impairment follow speech through real-time visual captions.'],
  ['Lie Detection Algorithm', 'Research', 'Experimental non-neural model exploring statistical and kinematic lip-motion analysis.'],
  ['Distance Amplifier', 'Research', 'Experimental optical and algorithmic module to enhance low-resolution, long-range mouth capture.'],
] as const;
const facts = [
  ['chip', 'Parameters', '250.4M'], ['frame', 'Frame rate', '25 fps'],
  ['layers', 'Vocabulary', '5,049 tokens'], ['lock', 'Processing', '100% local']
] as const;

function Brand({ onClick }: { onClick?: () => void }) {
  return <a className="brand" href="#top" onClick={onClick}><img src="./assets/mark.svg" width="38" height="36" alt="" />Visema-1</a>;
}

export default function App() {
  const [sheet, setSheet] = useState<'menu' | 'verify' | null>(null);
  const [page, setPage] = useState<'home' | 'media-kit'>(() =>
    window.location.hash === MEDIA_KIT_HASH ? 'media-kit' : 'home'
  );

  useEffect(() => {
    function syncRoute() {
      const next = window.location.hash === MEDIA_KIT_HASH ? 'media-kit' : 'home';
      setPage(next);
      if (next === 'media-kit') window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  function openMediaKit() {
    setSheet(null);
    if (window.location.hash !== MEDIA_KIT_HASH) {
      window.location.hash = MEDIA_KIT_HASH;
    } else {
      setPage('media-kit');
      window.scrollTo(0, 0);
    }
  }

  function goHome(targetId?: string) {
    setSheet(null);
    setPage('home');
    if (targetId && targetId !== 'top') {
      window.location.hash = '#' + targetId;
      requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView();
      });
    } else {
      window.location.hash = '#top';
      window.scrollTo(0, 0);
    }
  }

  const links = <>
    {navigation.map(([id, name]) =>
      <a key={id} href={'#' + id} onClick={e => {
        if (page === 'media-kit') {
          e.preventDefault();
          goHome(id);
        } else {
          setSheet(null);
        }
      }}>{name}</a>)}
    <a
      href={MEDIA_KIT_HASH}
      className={page === 'media-kit' ? 'nav-active' : undefined}
      aria-current={page === 'media-kit' ? 'page' : undefined}
      onClick={e => {
        e.preventDefault();
        openMediaKit();
      }}
    >
      Media Kit
    </a>
  </>;
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header id="top">
      <div className="wrap bar">
        <Brand onClick={() => goHome('top')} />
        <nav aria-label="Main">{links}</nav>
        <a className="button github" href={LINKS.repo} target="_blank" rel="noreferrer">
          <Icon name="github" />GitHub<Icon name="external" />
        </a>
        <button className="menu" aria-label="Open navigation" aria-haspopup="dialog" onClick={() => setSheet('menu')}>
          <Icon name="menu" />
        </button>
      </div>
    </header>
    <main id="main">
      {page === 'media-kit' ? (
        <MediaKitPage onBack={() => goHome('top')} />
      ) : (
        <>
      <section className="hero">
        <div className="wrap intro">
          <div className="pitch">
            <h1>Silent video in.<br /><span>Words out.</span></h1>
            <p>Visema-1 is an open-source visual speech recognition model. It reads lip movements in single-speaker video and transcribes speech entirely offline, without audio.</p>
            <div className="actions">
              <a className="button primary" href="#quickstart">Get started <Icon name="arrow" /></a>
              <a className="button" href={LINKS.release}><Icon name="download" />Download v1.0.0</a>
              <a className="button hf" href={LINKS.huggingface} target="_blank" rel="noreferrer">
                <Icon name="spark" />Hugging Face<Icon name="external" />
              </a>
            </div>
          </div>
          <img className="art" fetchPriority="high" width="1254" height="1254" alt="" src="./assets/providence.webp" />
        </div>
      </section>
      <div className="strip">
        <dl className="wrap facts">
          {facts.map(([icon, label, value]) => <div key={label}>
            <dt><Icon name={icon} />{label}</dt><dd>{value}</dd>
          </div>)}
        </dl>
      </div>
      <section id="studio" className="chapter wrap">
        <h2>Inside Visema Studio</h2>
        <p>Real end-to-end screen recording and captures from Visema Studio processing a silent 30-second video clip offline on CPU.</p>
        <figure className="demo-video">
          <video controls muted playsInline preload="metadata" poster="./assets/screenshots/studio-result.png">
            <source src="./assets/screenshots/studio-demo.mp4" type="video/mp4" />
          </video>
          <figcaption>End-to-end workflow: video upload, frame-by-frame lip tracking, CTC/Attention decoding, and synchronized caption playback.</figcaption>
        </figure>
        <div className="gallery">
          {screenshots.map(shot => (
            <figure className="shot" key={shot.src}>
              <img src={shot.src} alt={shot.title} loading="lazy" />
              <figcaption>
                <h3>{shot.title}</h3>
                <p>{shot.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section id="pipeline" className="chapter wrap">
        <h2>From frames to text</h2>
        <p>Follow a video through the five stages of Visema-1. Select a stage to inspect its inputs, outputs and settings.</p>
        <PipelineExplorer />
      </section>
      <section id="fusion" className="chapter wrap">
        <h2>Late fusion</h2>
        <p>Two decoders can disagree on what they see. Adjust the weight of the second decoder to see which transcript wins in this example.</p>
        <FusionLab />
        <p>To try it locally, set <code>VISEMA_SECONDARY</code> to a compatible checkpoint or <code>VISEMA_PLUGIN</code> to a trusted decoder plugin. Then run <code>visema speaker.mp4 --fusion --json</code>.</p>
      </section>
      <section id="assets" className="chapter wrap">
        <h2>Model card</h2>
        <dl className="specs">{MODEL_CARD.map(row => <div key={row.field}>
          <dt>{row.field}</dt><dd>{row.value}</dd>
        </div>)}</dl>
        <details>
          <summary>Runtime assets and checksums</summary>
          <p>Place the four files in <code>~/.visema</code> or set <code>VISEMA_HOME</code> to their parent directory.</p>
          {RUNTIME_ASSETS.map(asset => <div className="asset" key={asset.path}>
            <div><code>{asset.path}</code><p>{asset.sizeBytes} bytes</p></div>
            <div>{asset.purpose}<div className="hash"><code>SHA-256 {asset.sha256}</code>
              <CopyButton label="Copy hash" value={asset.sha256} /></div>
            </div>
          </div>)}
          <button className="button" aria-haspopup="dialog" onClick={() => setSheet('verify')}>Verify with PowerShell <Icon name="arrow" /></button>
        </details>
      </section>
      <section id="quickstart" className="chapter wrap">
        <h2>Run Visema-1 locally</h2>
        <p>Choose the standalone Windows app or install the package with Python 3.11.</p>
        <QuickstartPanel />
      </section>
      <section id="roadmap" className="chapter wrap">
        <h2>Roadmap</h2>
        <p>Visema-1 is part of a broader open research effort in assistive visual speech technology.</p>
        <dl className="specs">{roadmapItems.map(([title, status, detail]) => <div key={title}>
          <dt>{title}<span className="status-tag">{status}</span></dt><dd>{detail}</dd>
        </div>)}</dl>
        <div className="beta-notice" role="note">
          <strong>Public Beta Notice:</strong> Visema-1 is currently in Public Beta to help researchers understand the underlying logic and decoding algorithm rather than for commercial use. Our next stable release, <strong>Visema-1.5</strong> (targeting 87%–94% accuracy on internal benchmarks), will launch soon with the complete training dataset.
        </div>
      </section>
      <section id="ethics" className="chapter wrap">
        <h2>Responsible use</h2>
        <p>Get the speaker’s consent and have a person review each transcript. Avoid covert surveillance, impersonation, harassment and high-stakes decisions based on predictions.</p>
        <dl className="specs">
          <div><dt>Intended uses</dt><dd>Assistive communication, speech recovery in noisy settings and research into visual speech recognition.</dd></div>
          <div><dt>Limitations</dt><dd>Sounds like p, b and m can look identical on the lips. Errors can occur even with a clear frontal view, and ten-second windows can split words.</dd></div>
          <div><dt>Privacy</dt><dd>The model ignores audio and loads weights locally. Inference sends no telemetry and makes no cloud calls. Report vulnerabilities through <a href={LINKS.security}>GitHub</a> or <a href={'mailto:' + LINKS.contactEmail}>{LINKS.contactEmail}</a>.</dd></div>
        </dl>
        <a href={LINKS.ethics}>Read the responsible use guidelines <Icon name="external" /></a>
      </section>
        </>
      )}
    </main>
    <footer><div className="wrap">
      <div><Brand onClick={() => goHome('top')} /><p>Asimov Super Intelligence Lab</p></div>
      <nav aria-label="Resources">
        <a href={MEDIA_KIT_HASH} onClick={e => { e.preventDefault(); openMediaKit(); }}>Media Kit</a>
        <a href={LINKS.huggingface} target="_blank" rel="noreferrer">Hugging Face</a>
        {(['architecture','assets','fusion','reproducing','privacy','security','license'] as const)
        .map(key => <a href={LINKS[key]} key={key}>{key === 'license' ? 'Apache-2.0' : key}</a>)}
        <a href="./assets/visema-1-banner.png">Artwork</a>
      </nav>
    </div></footer>
    {sheet && <Sheet title={sheet === 'menu' ? 'Navigation' : 'Verify the assets'} onClose={() => setSheet(null)}>
      {sheet === 'menu' ? <nav aria-label="Mobile">{links}</nav> : <>
        <p>In PowerShell, open the folder containing your model weights. Run these commands and compare each SHA-256 value with the list.</p>
        <pre><code>{QUICKSTART_TABS[0].code}</code></pre>
        <CopyButton value={QUICKSTART_TABS[0].code} label="Copy commands" />
      </>}
    </Sheet>}
  </>;
}

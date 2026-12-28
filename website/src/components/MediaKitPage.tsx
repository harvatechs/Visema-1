import { useEffect, useRef, useState } from 'react';
import {
  BANNER_ASSET,
  COLOR_PALETTE,
  DEMO_ASSETS,
  LOGO_ASSETS,
  PRESS_COPY,
  PRESS_FACTS,
  SCREENSHOT_ASSETS,
  type BrandAsset,
} from '../content/mediaKit';
import { LINKS } from '../content/model';
import { CopyButton } from './CopyButton';
import { Icon } from './Icon';

const kitSections = [
  ['mk-logos', 'Logos'],
  ['mk-banner', 'Banner'],
  ['mk-demo', 'Live demo'],
  ['mk-screenshots', 'Screenshots'],
  ['mk-brand', 'Colors & type'],
  ['mk-press', 'Press & cite'],
] as const;

export function MediaKitPage({ onBack }: { onBack: () => void }) {
  const [demoTab, setDemoTab] = useState<'mp4' | 'gif'>('mp4');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightboxIndex !== null && !dialog.open) {
      dialog.showModal();
    } else if (lightboxIndex === null && dialog.open) {
      dialog.close();
    }
  }, [lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') {
        setLightboxIndex(i => (i === null ? null : (i + 1) % SCREENSHOT_ASSETS.length));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex(i =>
          i === null ? null : (i - 1 + SCREENSHOT_ASSETS.length) % SCREENSHOT_ASSETS.length
        );
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex]);

  const activeShot: BrandAsset | null =
    lightboxIndex !== null ? SCREENSHOT_ASSETS[lightboxIndex] : null;

  return (
    <div className="media-kit">
      <section className="mk-hero">
        <div className="wrap">
          <button className="mk-back" onClick={onBack}>
            <span className="mk-back-arrow" aria-hidden="true">←</span> Back to Visema-1 overview
          </button>
          <div className="mk-hero-grid">
            <div>
              <p className="mk-eyebrow">Official Brand & Press Resources</p>
              <h1>Media Kit</h1>
              <p className="mk-lead">
                High-resolution model logo, widescreen banner, vector mark, Studio screenshots, live offline demo, color tokens, and approved copy for articles, decks, and open-source integrations.
              </p>
              <div className="actions">
                <a className="button primary" href={BANNER_ASSET.src} download={BANNER_ASSET.file}>
                  <Icon name="download" />Download Banner
                </a>
                <a className="button" href={LOGO_ASSETS[0].src} download={LOGO_ASSETS[0].file}>
                  <Icon name="download" />Download Logo
                </a>
                <a className="button" href={LINKS.repo} target="_blank" rel="noreferrer">
                  <Icon name="github" />GitHub<Icon name="external" />
                </a>
              </div>
            </div>
            <div className="mk-hero-card">
              <img src={LOGO_ASSETS[0].src} alt="Visema-1 official logo" width="1254" height="1254" />
              <div className="mk-hero-meta">
                <span>visema-1-logo.png</span>
                <span>1254 × 1254</span>
              </div>
            </div>
          </div>
          <nav className="mk-jump" aria-label="Media kit sections">
            {kitSections.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="mk-jump-link"
                onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </section>

      <section id="mk-logos" className="chapter wrap">
        <div className="mk-section-head">
          <h2>Model Logo & Brand Marks</h2>
          <p>Use the square PNG for avatars and cards, the SVG mark for UI scaling and favicons, and the WebP emblem for lightweight web embeds.</p>
        </div>
        <div className="mk-logo-grid">
          {LOGO_ASSETS.map(asset => (
            <article className="mk-card" key={asset.id}>
              <div className={`mk-preview mk-preview-${asset.surface ?? 'dark'}`}>
                <img src={asset.src} alt={asset.title} loading="lazy" />
              </div>
              <div className="mk-card-body">
                <div className="mk-card-title">
                  <h3>{asset.title}</h3>
                  <span className="mk-badge">{asset.format}</span>
                </div>
                <p className="mk-card-usage">{asset.usage}</p>
                <dl className="mk-meta">
                  <div><dt>File</dt><dd><code>{asset.file}</code></dd></div>
                  <div><dt>Size</dt><dd>{asset.dimensions} · {asset.size}</dd></div>
                </dl>
                <div className="mk-card-actions">
                  <a className="button primary mk-btn-sm" href={asset.src} download={asset.file}>
                    <Icon name="download" />Download
                  </a>
                  <a className="button mk-btn-sm" href={asset.src} target="_blank" rel="noreferrer">
                    Open<Icon name="external" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="mk-banner" className="chapter wrap">
        <div className="mk-section-head">
          <h2>Model Banner & Social Preview</h2>
          <p>Official 16:9 artwork configured for Open Graph previews, release announcements, blog covers, and conference decks.</p>
        </div>
        <figure className="mk-banner-frame">
          <img src={BANNER_ASSET.src} alt={BANNER_ASSET.title} loading="lazy" />
          <figcaption className="mk-banner-bar">
            <div>
              <strong>{BANNER_ASSET.title}</strong>
              <p>{BANNER_ASSET.file} · {BANNER_ASSET.dimensions} · {BANNER_ASSET.size}</p>
            </div>
            <div className="mk-card-actions">
              <a className="button primary mk-btn-sm" href={BANNER_ASSET.src} download={BANNER_ASSET.file}>
                <Icon name="download" />Download PNG
              </a>
              <a className="button mk-btn-sm" href={BANNER_ASSET.src} target="_blank" rel="noreferrer">
                Full size<Icon name="external" />
              </a>
            </div>
          </figcaption>
        </figure>
      </section>

      <section id="mk-demo" className="chapter wrap">
        <div className="mk-section-head">
          <h2>Live Demo</h2>
          <p>End-to-end recording of Visema Studio transcribing a silent 30-second video clip offline on CPU. Switch between MP4 video playback and the looping GIF preview.</p>
        </div>
        <div className="mk-demo-tabs" role="tablist" aria-label="Demo format">
          <button
            role="tab"
            id="demo-tab-mp4"
            aria-selected={demoTab === 'mp4'}
            aria-controls="demo-panel"
            onClick={() => setDemoTab('mp4')}
          >
            MP4 Video <span className="mk-tab-meta">1.9 MB</span>
          </button>
          <button
            role="tab"
            id="demo-tab-gif"
            aria-selected={demoTab === 'gif'}
            aria-controls="demo-panel"
            onClick={() => setDemoTab('gif')}
          >
            Animated GIF <span className="mk-tab-meta">880×550 · 3.9 MB</span>
          </button>
        </div>
        <div id="demo-panel" role="tabpanel" aria-labelledby={demoTab === 'mp4' ? 'demo-tab-mp4' : 'demo-tab-gif'} className="mk-demo-panel">
          {demoTab === 'mp4' ? (
            <figure className="mk-demo-frame">
              <video controls muted playsInline loop preload="metadata" poster={DEMO_ASSETS.mp4.poster}>
                <source src={DEMO_ASSETS.mp4.src} type="video/mp4" />
              </video>
              <figcaption className="mk-banner-bar">
                <div>
                  <strong>{DEMO_ASSETS.mp4.title}</strong>
                  <p>{DEMO_ASSETS.mp4.file} · {DEMO_ASSETS.mp4.format} · {DEMO_ASSETS.mp4.size}</p>
                </div>
                <div className="mk-card-actions">
                  <a className="button primary mk-btn-sm" href={DEMO_ASSETS.mp4.src} download={DEMO_ASSETS.mp4.file}>
                    <Icon name="download" />Download MP4
                  </a>
                </div>
              </figcaption>
            </figure>
          ) : (
            <figure className="mk-demo-frame">
              <img src={DEMO_ASSETS.gif.src} alt={DEMO_ASSETS.gif.title} />
              <figcaption className="mk-banner-bar">
                <div>
                  <strong>{DEMO_ASSETS.gif.title}</strong>
                  <p>{DEMO_ASSETS.gif.file} · {DEMO_ASSETS.gif.dimensions} · {DEMO_ASSETS.gif.size}</p>
                </div>
                <div className="mk-card-actions">
                  <a className="button primary mk-btn-sm" href={DEMO_ASSETS.gif.src} download={DEMO_ASSETS.gif.file}>
                    <Icon name="download" />Download GIF
                  </a>
                </div>
              </figcaption>
            </figure>
          )}
        </div>
      </section>

      <section id="mk-screenshots" className="chapter wrap">
        <div className="mk-section-head">
          <h2>Visema Studio Screenshots</h2>
          <p>Unretouched 1440×900 desktop captures from the local Visema Studio interface. Click any screenshot to inspect full screen or download individually.</p>
        </div>
        <div className="gallery">
          {SCREENSHOT_ASSETS.map((shot, i) => (
            <figure className="shot mk-shot" key={shot.id}>
              <button
                className="mk-shot-trigger"
                onClick={() => setLightboxIndex(i)}
                aria-label={`Inspect ${shot.title} full screen`}
              >
                <img src={shot.src} alt={shot.title} loading="lazy" />
                <span className="mk-shot-hint">Click to enlarge</span>
              </button>
              <figcaption>
                <div className="mk-card-title">
                  <h3>{shot.title}</h3>
                  <span className="mk-badge">{shot.dimensions.split(' (')[0]}</span>
                </div>
                <p>{shot.usage}</p>
                <div className="mk-card-actions">
                  <a className="button mk-btn-sm" href={shot.src} download={shot.file}>
                    <Icon name="download" />Download PNG
                  </a>
                  <span className="mk-file-size">{shot.size}</span>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="mk-brand" className="chapter wrap">
        <div className="mk-section-head">
          <h2>Color Palette & Typography</h2>
          <p>Exact CSS custom properties used across the Visema-1 website and visual identity.</p>
        </div>
        <div className="mk-swatches">
          {COLOR_PALETTE.map(c => (
            <div className="mk-swatch" key={c.token}>
              <div className="mk-swatch-chip" style={{ backgroundColor: c.hex }} />
              <div className="mk-swatch-info">
                <strong>{c.name}</strong>
                <p>{c.role}</p>
                <div className="mk-swatch-footer">
                  <code>{c.hex}</code>
                  <CopyButton label="Copy" value={c.hex} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mk-type-grid">
          <div className="mk-type-card">
            <span className="mk-type-role">Display / Headings</span>
            <p className="mk-type-sample-display">Space Grotesk</p>
            <code>Weights 500, 600 · Tight tracking (-0.035em)</code>
          </div>
          <div className="mk-type-card">
            <span className="mk-type-role">Body / UI Copy</span>
            <p className="mk-type-sample-sans">Inter</p>
            <code>Weights 400, 500, 600 · Line height 1.65</code>
          </div>
          <div className="mk-type-card">
            <span className="mk-type-role">Code / Specs / Data</span>
            <p className="mk-type-sample-mono">IBM Plex Mono</p>
            <code>Weights 400, 500 · Tensors & checksums</code>
          </div>
        </div>
      </section>

      <section id="mk-press" className="chapter wrap">
        <div className="mk-section-head">
          <h2>Press Copy, Key Facts & Citation</h2>
          <p>Approved descriptions and technical metadata for journalists, researchers, and community posts.</p>
        </div>

        <div className="mk-copy-grid">
          <div className="mk-copy-card">
            <div className="mk-copy-head">
              <span>One-line tagline</span>
              <CopyButton label="Copy tagline" value={PRESS_COPY.tagline} />
            </div>
            <p className="mk-copy-quote">{PRESS_COPY.tagline}</p>
          </div>
          <div className="mk-copy-card">
            <div className="mk-copy-head">
              <span>Short description</span>
              <CopyButton label="Copy summary" value={PRESS_COPY.shortBio} />
            </div>
            <p>{PRESS_COPY.shortBio}</p>
          </div>
        </div>

        <div className="mk-copy-card mk-copy-full">
          <div className="mk-copy-head">
            <span>Full boilerplate</span>
            <CopyButton label="Copy boilerplate" value={PRESS_COPY.fullBoilerplate} />
          </div>
          <p>{PRESS_COPY.fullBoilerplate}</p>
        </div>

        <dl className="specs">
          {PRESS_FACTS.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="code-panel">
          <div>
            <span>bibtex</span>
            <CopyButton label="Copy BibTeX" value={PRESS_COPY.bibtex} />
          </div>
          <pre tabIndex={0}><code>{PRESS_COPY.bibtex}</code></pre>
        </div>

        <div className="mk-guidelines">
          <div className="mk-guide-col">
            <h3>Recommended usage</h3>
            <ul>
              <li>Preserve clear padding and aspect ratios on the logo and banner.</li>
              <li>Present Visema-1 as an offline visual speech recognition model (Public Beta).</li>
              <li>Credit Asimov Super Intelligence Lab and link to the official GitHub or Hugging Face repository.</li>
            </ul>
          </div>
          <div className="mk-guide-col">
            <h3>Please avoid</h3>
            <ul>
              <li>Stretching, recoloring, or placing the logo over low-contrast noisy backgrounds.</li>
              <li>Claiming published WER benchmarks or commercial stability prior to Visema-1.5.</li>
              <li>Framing the model for covert surveillance or non-consensual lip reading.</li>
            </ul>
          </div>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        className="mk-lightbox"
        aria-label={activeShot ? activeShot.title : 'Screenshot preview'}
        onCancel={() => setLightboxIndex(null)}
        onClick={e => {
          if (e.target === e.currentTarget) setLightboxIndex(null);
        }}
      >
        {activeShot && (
          <div className="mk-lightbox-inner">
            <div className="mk-lightbox-head">
              <div>
                <strong>{activeShot.title}</strong>
                <span>{activeShot.dimensions} · {activeShot.size}</span>
              </div>
              <div className="mk-card-actions">
                <a className="button primary mk-btn-sm" href={activeShot.src} download={activeShot.file}>
                  <Icon name="download" />Download
                </a>
                <button
                  className="mk-lightbox-close"
                  aria-label="Close preview"
                  onClick={() => setLightboxIndex(null)}
                >
                  <Icon name="close" />
                </button>
              </div>
            </div>
            <img src={activeShot.src} alt={activeShot.title} />
            <div className="mk-lightbox-nav">
              <button
                className="button mk-btn-sm"
                onClick={() =>
                  setLightboxIndex(i =>
                    i === null ? null : (i - 1 + SCREENSHOT_ASSETS.length) % SCREENSHOT_ASSETS.length
                  )
                }
              >
                ← Previous
              </button>
              <span className="mk-file-size">
                {(lightboxIndex ?? 0) + 1} / {SCREENSHOT_ASSETS.length}
              </span>
              <button
                className="button mk-btn-sm"
                onClick={() =>
                  setLightboxIndex(i => (i === null ? null : (i + 1) % SCREENSHOT_ASSETS.length))
                }
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

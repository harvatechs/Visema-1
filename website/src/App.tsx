import { useState } from 'react';
import { CopyButton } from './components/CopyButton';
import { EyeEmblem } from './components/EyeEmblem';
import { FusionLab } from './components/FusionLab';
import { PipelineExplorer } from './components/PipelineExplorer';
import { QuickstartPanel } from './components/QuickstartPanel';
import { TokenLattice } from './components/TokenLattice';
import { LINKS, MODEL_CARD, RUNTIME_ASSETS } from './content/model';

const NAV_ITEMS = [
  { href: '#pipeline', label: 'Architecture' },
  { href: '#fusion', label: 'Late Fusion' },
  { href: '#assets', label: 'Model Card' },
  { href: '#quickstart', label: 'Quickstart' },
  { href: '#ethics', label: 'Ethics' },
];

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-link">
            <img src="./assets/mark.svg" alt="" width="28" height="26" />
            <span>Visema-1</span>
          </a>

          <nav className="nav-links" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>

          <a
            href={LINKS.release}
            target="_blank"
            rel="noreferrer"
            className="header-cta"
          >
            Release v1.0.0
          </a>

          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        {menuOpen && (
          <nav id="mobile-nav" className="mobile-drawer" aria-label="Mobile">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <a
              href={LINKS.release}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMenuOpen(false)}
            >
              Download v1.0.0
            </a>
          </nav>
        )}
      </header>

      <main id="main">
        <section id="top" className="hero">
          <TokenLattice />
          <div className="hero-vignette" aria-hidden="true" />

          <div className="container hero-inner">
            <div>
              <h1 className="hero-title">Silent video in. Words out.</h1>
              <p className="hero-lead">
                Visema-1 is a 250.4M-parameter open-source visual speech recognition model by
                Asimov Super Intelligence Lab. It reads lip and mouth motion from single-speaker
                25 fps video, completely offline, with no audio decoder and no telemetry.
              </p>

              <div className="hero-actions">
                <a href="#quickstart" className="btn-primary">
                  Get started
                </a>
                <a
                  href={LINKS.repo}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary"
                >
                  View source on GitHub
                </a>
              </div>

              <dl className="hero-facts">
                <div>
                  <dt className="hero-fact-label">Parameters</dt>
                  <dd className="hero-fact-value">250,383,410</dd>
                </div>
                <div>
                  <dt className="hero-fact-label">Subword vocab</dt>
                  <dd className="hero-fact-value">5,049 tokens</dd>
                </div>
                <div>
                  <dt className="hero-fact-label">Execution</dt>
                  <dd className="hero-fact-value">100% local</dd>
                </div>
              </dl>
            </div>

            <EyeEmblem />
          </div>
        </section>

        <section id="pipeline" className="section">
          <div className="container">
            <div className="section-header">
              <h2 className="section-title">End-to-end visual pipeline</h2>
              <p className="section-desc">
                Five stages turn raw RGB frames into ranked subword hypotheses. Select any stage to
                inspect its module path, tensor shape, and exact hyperparameters.
              </p>
            </div>

            <PipelineExplorer />
          </div>
        </section>

        <section className="section" aria-label="Model artwork">
          <div className="container">
            <figure style={{ margin: 0 }}>
              <div className="banner-frame">
                <img
                  src="./assets/visema-1-banner.png"
                  alt="Visema-1 model card banner depicting the triangular eye motif and speech transitioning into discrete tokens"
                  loading="lazy"
                />
              </div>
              <figcaption className="banner-caption">
                <span>Visema-1 model card artwork from the Apache-2.0 repository.</span>
                <span>Asimov Super Intelligence Lab</span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="fusion" className="section">
          <div className="container">
            <div className="section-header">
              <h2 className="section-title">Dual-decoder late fusion</h2>
              <p className="section-desc">
                Pass <code>--fusion</code> with a second checkpoint (<code>VISEMA_SECONDARY</code>)
                or a trusted decoder plugin (<code>VISEMA_PLUGIN</code>) to rescore every unique
                hypothesis across two models using mean token log probabilities.
              </p>
            </div>

            <FusionLab />
          </div>
        </section>

        <section id="assets" className="section">
          <div className="container">
            <div className="section-header">
              <h2 className="section-title">Model card and runtime assets</h2>
              <p className="section-desc">
                Weights load exclusively from local disk via <code>safetensors</code> with{' '}
                <code>VISEMA_HOME</code>. Checksums below match <code>docs/assets.md</code> exactly.
              </p>
            </div>

            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Field</th>
                  <th scope="col">Specification</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {MODEL_CARD.map((row) => (
                  <tr key={row.field}>
                    <td>{row.field}</td>
                    <td>{row.value}</td>
                    <td>
                      <span
                        className={`status-dot ${
                          row.status === 'verified' ? 'status-verified' : 'status-pending'
                        }`}
                        aria-hidden="true"
                      />
                      {row.status === 'verified' ? 'Documented' : 'Pending'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="assets-list">
              {RUNTIME_ASSETS.map((asset) => (
                <div key={asset.path} className="asset-row">
                  <div>
                    <div className="asset-path">{asset.path}</div>
                    <div className="asset-size">{asset.sizeBytes} bytes</div>
                  </div>
                  <div>
                    <p className="asset-purpose">{asset.purpose}</p>
                    <div className="hash-row">
                      <span className="hash-value">SHA-256: {asset.sha256}</span>
                      <CopyButton value={asset.sha256} label="Copy hash" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="quickstart" className="section">
          <div className="container">
            <div className="section-header">
              <h2 className="section-title">Run it locally</h2>
              <p className="section-desc">
                Download the standalone Windows desktop app or install the Python 3.11 package.
                Importing or running <code>visema</code> never triggers network downloads.
              </p>
            </div>

            <QuickstartPanel />
          </div>
        </section>

        <section id="ethics" className="section" style={{ borderBottom: 0 }}>
          <div className="container">
            <div className="section-header">
              <h2 className="section-title">Ethics, privacy, and limits</h2>
              <p className="section-desc">
                Released under Apache-2.0 for accessibility, assistive communication, and open
                research, accompanied by non-binding responsible-use guidelines.
              </p>
            </div>

            <div className="ethics-grid">
              <div className="ethics-col">
                <h3>Intended uses</h3>
                <ul className="ethics-list">
                  <li>Silent-speech interfaces for people with speech or vocal-cord impairments.</li>
                  <li>Speech recovery in noisy industrial, medical, or public environments.</li>
                  <li>Academic research in spatiotemporal vision and multi-modal fusion.</li>
                </ul>
              </div>

              <div className="ethics-col">
                <h3>Privacy and security</h3>
                <ul className="ethics-list">
                  <li>Audio streams are ignored at decode time; only video frames enter the model.</li>
                  <li>Zero telemetry, zero cloud calls, and strict local safetensors weight loading.</li>
                  <li>
                    Report vulnerabilities via GitHub Security Advisories or{' '}
                    <a href={`mailto:${LINKS.contactEmail}`}>{LINKS.contactEmail}</a>.
                  </li>
                </ul>
              </div>

              <div className="ethics-col">
                <h3>Known limitations</h3>
                <ul className="ethics-list">
                  <li>Homophenes such as /p/, /b/, and /m/ cannot be separated from lips alone.</li>
                  <li>Predictions can contain errors even on well-lit, frontal single-speaker video.</li>
                  <li>Fixed 10-second windows can split words across segment boundaries.</li>
                </ul>
              </div>
            </div>

            <p className="ethics-note">
              Covert surveillance, non-consensual lip-reading, harassment, impersonation, and
              unverified high-stakes decisions are strongly discouraged in{' '}
              <a href={LINKS.ethics} target="_blank" rel="noreferrer">
                ETHICS.md
              </a>
              . Always review generated transcripts with a human in the loop.
            </p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <img src="./assets/mark.svg" alt="" width="24" height="22" />
            <span>Visema-1 · Asimov Super Intelligence Lab · Apache-2.0</span>
          </div>

          <nav className="footer-links" aria-label="Footer">
            <a href={LINKS.architecture} target="_blank" rel="noreferrer">
              Architecture
            </a>
            <a href={LINKS.assets} target="_blank" rel="noreferrer">
              Assets
            </a>
            <a href={LINKS.fusion} target="_blank" rel="noreferrer">
              Fusion
            </a>
            <a href={LINKS.reproducing} target="_blank" rel="noreferrer">
              Reproducing
            </a>
            <a href={LINKS.privacy} target="_blank" rel="noreferrer">
              Privacy
            </a>
            <a href={LINKS.security} target="_blank" rel="noreferrer">
              Security
            </a>
            <a href={LINKS.license} target="_blank" rel="noreferrer">
              License
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
}

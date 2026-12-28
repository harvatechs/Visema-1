export interface BrandAsset {
  id: string;
  title: string;
  file: string;
  src: string;
  format: string;
  dimensions: string;
  size: string;
  usage: string;
  surface?: 'dark' | 'light' | 'check';
}

export interface ColorToken {
  name: string;
  token: string;
  hex: string;
  role: string;
}

export const LOGO_ASSETS: BrandAsset[] = [
  {
    id: 'logo-png',
    title: 'Visema-1 Model Logo',
    file: 'visema-1-logo.png',
    src: './assets/visema-1-logo.png',
    format: 'PNG',
    dimensions: '1254 × 1254 px (1:1)',
    size: '908 KB',
    usage: 'Primary square model icon for GitHub, Hugging Face, release cards, press articles, and presentations.',
    surface: 'dark',
  },
  {
    id: 'mark-svg',
    title: 'Vector Brand Mark',
    file: 'mark.svg',
    src: './assets/mark.svg',
    format: 'SVG',
    dimensions: 'Scalable vector',
    size: '452 B',
    usage: 'Header icon, favicon, monochrome print layouts, and crisp UI scaling at any resolution.',
    surface: 'check',
  },
  {
    id: 'hero-emblem',
    title: 'Hero Emblem Artwork',
    file: 'providence.webp',
    src: './assets/providence.webp',
    format: 'WebP',
    dimensions: '1254 × 1254 px (1:1)',
    size: '374 KB',
    usage: 'Lightweight web emblem used in the Visema-1 landing page hero with blend-mode styling.',
    surface: 'dark',
  },
];

export const BANNER_ASSET: BrandAsset = {
  id: 'banner-png',
  title: 'Visema-1 Model Banner',
  file: 'visema-1-banner.png',
  src: './assets/visema-1-banner.png',
  format: 'PNG',
  dimensions: '1672 × 941 px (16:9)',
  size: '2.3 MB',
  usage: 'Official widescreen cover image for Open Graph previews, blog headers, YouTube thumbnails, and conference slides.',
};

export const DEMO_ASSETS = {
  mp4: {
    id: 'demo-mp4',
    title: 'Visema Studio End-to-End Demo (Video)',
    file: 'studio-demo.mp4',
    src: './assets/screenshots/studio-demo.mp4',
    poster: './assets/screenshots/studio-result.png',
    format: 'MP4 (H.264)',
    dimensions: '16:10 Widescreen',
    size: '1.9 MB',
    usage: 'Full screen recording showing silent video import, frame-by-frame lip tracking, CTC/Attention decoding, and synchronized caption playback offline on CPU.',
  },
  gif: {
    id: 'demo-gif',
    title: 'Visema Studio Demo (Animated GIF)',
    file: 'studio-demo.gif',
    src: './assets/screenshots/studio-demo.gif',
    format: 'GIF',
    dimensions: '880 × 550 px (16:10)',
    size: '3.9 MB',
    usage: 'Self-contained looping animation ready to embed directly in GitHub READMEs, release notes, Discord, and documentation.',
  },
};

export const SCREENSHOT_ASSETS: BrandAsset[] = [
  {
    id: 'shot-home',
    title: 'Local Studio Workspace',
    file: 'studio-home.png',
    src: './assets/screenshots/studio-home.png',
    format: 'PNG',
    dimensions: '1440 × 900 px (16:10)',
    size: '182 KB',
    usage: 'Initial workspace with drag-and-drop video input, bundled sample clip loader, live CPU/RAM metrics, and offline processing indicator.',
  },
  {
    id: 'shot-processing',
    title: 'Frame-by-Frame Processing',
    file: 'studio-processing.png',
    format: 'PNG',
    src: './assets/screenshots/studio-processing.png',
    dimensions: '1440 × 900 px (16:10)',
    size: '183 KB',
    usage: 'Real-time progress bar, elapsed timer, ETA estimate, and live terminal output while resampling muted 25 fps video.',
  },
  {
    id: 'shot-result',
    title: 'Lip Landmark Tracking & Transcript',
    file: 'studio-result.png',
    src: './assets/screenshots/studio-result.png',
    format: 'PNG',
    dimensions: '1440 × 900 px (16:10)',
    size: '276 KB',
    usage: 'Completed inference showing overlaid mouth ROI contours, lip-motion waveform, and timestamped subword transcription.',
  },
  {
    id: 'shot-playback',
    title: 'Synchronized Playback & Captions',
    file: 'studio-playback.png',
    src: './assets/screenshots/studio-playback.png',
    format: 'PNG',
    dimensions: '1440 × 900 px (16:10)',
    size: '339 KB',
    usage: 'Word-level highlight playback synchronized with muted video, with one-click copy and SRT subtitle export.',
  },
];

export const COLOR_PALETTE: ColorToken[] = [
  { name: 'Obsidian', token: '--bg', hex: '#070908', role: 'Primary page background' },
  { name: 'Forest Surface', token: '--surface', hex: '#0c100e', role: 'Cards, panels, and code surfaces' },
  { name: 'Off-White Ink', token: '--ink', hex: '#eef1ed', role: 'Primary headings and body ink' },
  { name: 'Brass Accent', token: '--brass', hex: '#f3c474', role: 'Primary CTAs, highlights, active states' },
  { name: 'Matrix Mint', token: '--mint', hex: '#3ee6a8', role: 'Code, tensor shapes, telemetry accents' },
  { name: 'Crimson Echo', token: '--crimson', hex: '#c93b63', role: 'Reserved status and warning accent' },
];

export const PRESS_COPY = {
  tagline: 'Silent video in. Words out.',
  shortBio:
    'Visema-1 is an open-source 250.4M-parameter visual speech recognition model by Asimov Super Intelligence Lab that transcribes silent single-speaker video completely offline, with zero audio dependency.',
  fullBoilerplate:
    'Visema-1 is an open-source end-to-end visual speech recognition (VSR) model developed by Asimov Super Intelligence Lab. Built on a 3D/2D ResNet visual frontend, a 12-block Conformer encoder (d=768, 12 heads), and a hybrid 6-block Transformer + CTC decoder over a 5,049-token SentencePiece vocabulary, Visema-1 reads lip movements in muted 25 fps single-speaker video and produces transcripts completely locally with zero cloud calls or telemetry. Released under Apache-2.0 with the Visema Studio web interface and standalone Windows executable.',
  bibtex: `@software{visema1_2026,
  title   = {Visema-1: Open-Source Visual Speech Recognition},
  author  = {{Asimov Super Intelligence Lab}},
  year    = {2026},
  version = {1.0.0},
  license = {Apache-2.0},
  url     = {https://github.com/harvatechs/Visema-1}
}`,
};

export const PRESS_FACTS: [string, string][] = [
  ['Official Name', 'Visema-1'],
  ['Organization', 'Asimov Super Intelligence Lab'],
  ['Release', 'v1.0.0 (Public Beta)'],
  ['Parameters', '250,383,410 across 767 tensors'],
  ['Architecture', '3D/2D ResNet + 12-block Conformer + 6-block Transformer / CTC'],
  ['Input', 'Video-only, 25 fps, 88×88 grayscale mouth ROI (no audio)'],
  ['Vocabulary', '5,049 tokens (SentencePiece unigram + blank + sos/eos)'],
  ['License', 'Apache License 2.0'],
  ['Contact', 'heyharva@gmail.com'],
];

export interface PipelineStage {
  id: string;
  step: number;
  label: string;
  shortLabel: string;
  module: string;
  inputShape: string;
  outputShape: string;
  summary: string;
  specs: { key: string; value: string }[];
}

export interface RuntimeAsset {
  path: string;
  sizeBytes: string;
  sha256: string;
  purpose: string;
}

export interface ModelCardRow {
  field: string;
  value: string;
  status?: 'verified' | 'pending';
}

export const LINKS = {
  repo: 'https://github.com/harvatechs/Visema-1',
  huggingface: 'https://huggingface.co/harvadeeplabs/Visema-1',
  release: 'https://github.com/harvatechs/Visema-1/releases/tag/v1.0.0',
  license: 'https://github.com/harvatechs/Visema-1/blob/main/LICENSE',
  ethics: 'https://github.com/harvatechs/Visema-1/blob/main/ETHICS.md',
  privacy: 'https://github.com/harvatechs/Visema-1/blob/main/PRIVACY.md',
  security: 'https://github.com/harvatechs/Visema-1/blob/main/SECURITY.md',
  architecture: 'https://github.com/harvatechs/Visema-1/blob/main/docs/architecture.md',
  assets: 'https://github.com/harvatechs/Visema-1/blob/main/docs/assets.md',
  fusion: 'https://github.com/harvatechs/Visema-1/blob/main/docs/fusion.md',
  reproducing: 'https://github.com/harvatechs/Visema-1/blob/main/docs/reproducing.md',
  contactEmail: 'heyharva@gmail.com',
} as const;

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 'video',
    step: 1,
    label: 'Frame Extraction',
    shortLabel: 'Video',
    module: 'visema.video.frames',
    inputShape: 'RGB Video (any FPS)',
    outputShape: '[T, H, W, 3] @ 25 fps',
    summary:
      'Resamples input video to 25 fps using PyAV and the FFmpeg timestamp-aware fps filter graph. Audio streams are never decoded.',
    specs: [
      { key: 'Frame rate', value: '25 fps' },
      { key: 'Audio decoding', value: 'Disabled' },
      { key: 'Filter graph', value: 'PyAV / FFmpeg fps=25' },
      { key: 'Flushing', value: 'End-of-stream buffered flush' },
    ],
  },
  {
    id: 'align',
    step: 2,
    label: 'Single-Pass Mouth Alignment',
    shortLabel: 'Alignment',
    module: 'visema.video.align',
    inputShape: '[T, H, W, 3] RGB',
    outputShape: '[B, T, 1, 88, 88]',
    summary:
      'MediaPipe FaceDetection locates the largest face per frame. Missing landmarks interpolate linearly, smooth across a symmetric window (radius up to 6 frames), and warp in one affine pass to a 96x96 mouth ROI before center-cropping to 88x88.',
    specs: [
      { key: 'Detector', value: 'MediaPipe FaceDetection (models 1, 0)' },
      { key: 'Detection floor', value: '>= 50% frames or ValueError' },
      { key: 'Transform', value: 'LMEDS partial affine, single warpAffine' },
      { key: 'Normalization', value: 'Grayscale /255, mean 0.421, std 0.165' },
    ],
  },
  {
    id: 'frontend',
    step: 3,
    label: '3D/2D ResNet Frontend',
    shortLabel: 'Frontend',
    module: 'visema.nn.backend.frontend.resnet',
    inputShape: '[B, T, 1, 88, 88]',
    outputShape: '[B, T, 512]',
    summary:
      'A spatiotemporal 3D convolution stem feeds a 2D ResNet backbone that captures short-range lip articulation dynamics at each frame, producing a 512-dimensional visual vector projected to 768 dimensions.',
    specs: [
      { key: 'Stem', value: '3D spatiotemporal convolution' },
      { key: 'Backbone', value: '2D ResNet stages' },
      { key: 'Raw output', value: '512 dims per frame' },
      { key: 'Projection', value: 'Linear(512, 768)' },
    ],
  },
  {
    id: 'encoder',
    step: 4,
    label: 'Conformer Encoder',
    shortLabel: 'Conformer',
    module: 'visema.nn.backend.encoder.conformer_encoder',
    inputShape: '[B, T, 768]',
    outputShape: '[B, T, 768]',
    summary:
      'Twelve Conformer blocks combine global multi-head self-attention with depthwise separable convolutions to model coarticulation across entire utterances.',
    specs: [
      { key: 'Blocks', value: '12' },
      { key: 'Model dim', value: '768' },
      { key: 'Attention heads', value: '12' },
      { key: 'FFN / DWConv kernel', value: '3072 units / 31 frames' },
    ],
  },
  {
    id: 'decoder',
    step: 5,
    label: 'Hybrid CTC / Attention Decode',
    shortLabel: 'Decoder',
    module: 'visema.inference / batch_beam_search',
    inputShape: '[B, T, 768]',
    outputShape: 'Subword tokens (vocab 5,049)',
    summary:
      'A 6-layer Transformer decoder and a CTC prefix scorer jointly rank hypotheses over 5,047 SentencePiece unigram pieces plus blank and shared sos/eos symbols.',
    specs: [
      { key: 'Transformer decoder', value: '6 blocks, d=768, 12 heads, weight 0.9' },
      { key: 'CTC branch', value: 'Linear(768, 5049), dropout 0.1, weight 0.1' },
      { key: 'Vocabulary', value: '0 <blank>, 1..5047 pieces, 5048 <sos>/<eos>' },
      { key: 'Beam search', value: 'Default beam=8 (range 1..40)' },
    ],
  },
];

export const RUNTIME_ASSETS: RuntimeAsset[] = [
  {
    path: 'Visema-1.safetensors',
    sizeBytes: '1,001,732,264',
    sha256: '5622541BDD2CC53FFEE3D93F411EB1575112D7DE3609975336175862E7D60F72',
    purpose: 'Primary model weights (767 tensors, 250,383,410 parameters, Apache-2.0 metadata)',
  },
  {
    path: 'visema/unigram5000_units.txt',
    sizeBytes: '78,825',
    sha256: 'FEA5A871E8754A2714CA9731BB1446AB65A3983419C1FF88CBF914786605AC20',
    purpose: 'UTF-8 subword piece and integer ID table (5,047 pieces, <unk> at index 1)',
  },
  {
    path: 'visema/unigram5000.model',
    sizeBytes: '327,113',
    sha256: '2C1D648CCF5FDCE6612ECBEA2FFBD1CAB5AABC90458781186175C3911C4BDB1E',
    purpose: 'SentencePiece unigram tokenizer used for rescoring and output adaptation',
  },
  {
    path: 'visema/20words_mean_face.npy',
    sizeBytes: '1,168',
    sha256: 'DBF68B2044171E1160716DF7C53E8BBFAA0EE8C61FB41171D04CB6092BB81422',
    purpose: 'Numeric 68 x 2 facial landmark template in 256-pixel coordinates for alignment',
  },
];

export const MODEL_CARD: ModelCardRow[] = [
  { field: 'Parameters', value: '250,383,410 across 767 tensors in Visema-1.safetensors', status: 'verified' },
  {
    field: 'Architecture',
    value: '3D/2D ResNet frontend + 12-block Conformer (d=768, 12 heads) + 6-block Transformer decoder + CTC (5,049 vocab)',
    status: 'verified',
  },
  {
    field: 'Input modality',
    value: 'Video-only, 25 fps, 88x88 grayscale mouth crop (audio streams ignored)',
    status: 'verified',
  },
  { field: 'License', value: 'Apache License 2.0 (source code), non-binding ethics guidelines', status: 'verified' },
  {
    field: 'Training corpus',
    value: 'Documentation pending. Verify upstream corpus license terms before redistributing weights.',
    status: 'pending',
  },
  {
    field: 'Published WER benchmarks',
    value: 'Not yet published. Run visema-dataset evaluate on your speaker-disjoint manifest.',
    status: 'pending',
  },
  { field: 'Maintainer', value: 'Asimov Super Intelligence Lab · heyharva@gmail.com', status: 'verified' },
];

export interface QuickstartTab {
  id: 'exe' | 'cli' | 'python' | 'eval';
  label: string;
  caption: string;
  language: string;
  code: string;
}

export const QUICKSTART_TABS: QuickstartTab[] = [
  {
    id: 'exe',
    label: 'Windows App',
    caption:
      'Download Visema-Studio.exe from the release page and open it on Windows. The app includes the model weights, tokenizer, landmark template, Python and FFmpeg.',
    language: 'powershell',
    code: `Get-FileHash -Algorithm SHA256 -Path \`
  Visema-1.safetensors, \`
  visema\\unigram5000_units.txt, \`
  visema\\unigram5000.model, \`
  visema\\20words_mean_face.npy`,
  },
  {
    id: 'cli',
    label: 'CLI',
    caption: 'Place the runtime assets in ~/.visema. Run these commands in Bash with Python 3.11 and Git installed. Replace the sample filenames with your own videos.',
    language: 'sh',
    code: `git clone https://github.com/harvatechs/Visema-1.git
cd Visema-1
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-lock.txt
python -m pip install .

export VISEMA_HOME="$HOME/.visema"

visema speaker.mp4 --json
visema mouth_crop.mp4 --cropped --beam 8
`,
  },
  {
    id: 'python',
    label: 'Python API',
    caption: 'Embed Visema1 directly inside local accessibility tools, offline workflows, or research scripts.',
    language: 'python',
    code: `from visema import Visema1

engine = Visema1(device="cpu", beam=8)
result = engine.transcribe("speaker.mp4")
print(result["text"])`,
  },
  {
    id: 'eval',
    label: 'Evaluate & Adapt',
    caption: 'Run speaker-disjoint WER evaluation or fine-tune CTC and decoder output projections into safetensors.',
    language: 'sh',
    code: `# evaluation.jsonl line format:
# {"video": "clips/one.mp4", "text": "HELLO WORLD", "cropped": false}

visema-dataset evaluate evaluation.jsonl
visema-dataset adapt training.jsonl --output adapted.safetensors --epochs 3 --lr 1e-5
visema-dataset evaluate evaluation.jsonl --weights adapted.safetensors`,
  },
];


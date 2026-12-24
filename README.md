<div align="center">

<img src="docs/images/visema-1-logo.png" alt="Visema-1 Logo" width="136" />

<h1>Visema-1</h1>

<p><strong>Open-Source Visual Speech Recognition</strong> · <strong>Built by Asimov Super Intelligence Lab</strong> · <strong>License: Apache-2.0</strong></p>

<p>
  <a href="https://huggingface.co/harvadeeplabs/Visema-1"><img src="https://img.shields.io/badge/%F0%9F%A4%97%20Hugging%20Face-harvadeeplabs%2FVisema--1-FFD21E?style=for-the-badge" alt="Hugging Face" /></a>
  <a href="https://github.com/harvatechs/Visema-1"><img src="https://img.shields.io/badge/GitHub-harvatechs%2FVisema--1-181717?style=for-the-badge&logo=github" alt="GitHub" /></a>
  <a href="https://github.com/harvatechs/Visema-1/releases/tag/v1.0.0"><img src="https://img.shields.io/badge/Windows_App-Visema--Studio.exe-0078D4?style=for-the-badge&logo=windows" alt="Windows App" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-2EA043?style=for-the-badge" alt="Apache-2.0" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Status-Public_Beta-F59E0B?style=flat-square" alt="Public Beta" />
  <img src="https://img.shields.io/badge/Parameters-250.4M-8957E5?style=flat-square" alt="250.4M Params" />
  <img src="https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.11" />
  <img src="https://img.shields.io/badge/PyTorch-2.8.0-EE4C2C?style=flat-square&logo=pytorch&logoColor=white" alt="PyTorch" />
  <img src="https://img.shields.io/badge/Weights-Safetensors-6366F1?style=flat-square" alt="Safetensors" />
  <img src="https://img.shields.io/badge/Modality-Video_Only_(No_Audio)-0EA5E9?style=flat-square" alt="Video Only" />
  <img src="https://img.shields.io/badge/Execution-100%25_Offline-10B981?style=flat-square" alt="100% Offline" />
  <a href="https://github.com/harvatechs/Visema-1/actions"><img src="https://img.shields.io/badge/CI-Windows_%26_Linux-22C55E?style=flat-square&logo=githubactions&logoColor=white" alt="CI" /></a>
</p>

<p>
  <a href="docs/architecture.md"><img src="https://img.shields.io/badge/Docs-Architecture-1F2937?style=flat-square" alt="Architecture" /></a>
  <a href="docs/assets.md"><img src="https://img.shields.io/badge/Docs-Runtime_Assets-1F2937?style=flat-square" alt="Runtime Assets" /></a>
  <a href="docs/fusion.md"><img src="https://img.shields.io/badge/Docs-Late_Fusion-1F2937?style=flat-square" alt="Late Fusion" /></a>
  <a href="docs/reproducing.md"><img src="https://img.shields.io/badge/Docs-Reproducing_%26_Eval-1F2937?style=flat-square" alt="Reproducing & Evaluation" /></a>
  <a href="#roadmap"><img src="https://img.shields.io/badge/Explore-Roadmap-1F2937?style=flat-square" alt="Roadmap" /></a>
</p>

<br />

<img src="docs/images/visema-1-banner.png" alt="Visema-1 Model Card Banner" width="840" />

</div>

<br />

Visema-1 is a ~250.4M-parameter (`250,383,410`) end-to-end visual speech recognition (VSR) system that transcribes silent, single-speaker video from lip and mouth movements—completely offline, with zero audio dependency and zero telemetry.

> **Responsible Use Guidelines**: Visema-1 is released to advance accessibility, assistive communication, and open research. Please review our non-binding [Ethical Use & Responsible AI Guidelines](ETHICS.md) and [Privacy Guidelines](PRIVACY.md). These guidelines do not modify the OSI-approved Apache-2.0 license.

---

## Inside Visema Studio

<div align="center">

<a href="https://github.com/harvatechs/Visema-1/raw/main/website/public/assets/screenshots/studio-demo.mp4">
  <img src="website/public/assets/screenshots/studio-demo.gif" alt="Visema Studio End-to-End Auto-Playing Demo" width="840" />
</a>

<p>
  <a href="https://github.com/harvatechs/Visema-1/raw/main/website/public/assets/screenshots/studio-demo.mp4"><img src="https://img.shields.io/badge/%E2%96%B6%20Watch_Full_Demo-MP4_(1.85_MB)-F59E0B?style=for-the-badge" alt="Watch Full Demo MP4" /></a>
  <a href="https://huggingface.co/harvadeeplabs/Visema-1"><img src="https://img.shields.io/badge/Stream_on-Hugging_Face-FFD21E?style=for-the-badge" alt="Stream on Hugging Face" /></a>
</p>

<sub>Trimmed end-to-end demo (no waiting/loading): upload → processing → <code>750/750</code> frames tracked → 71 words decoded → synchronized captions.</sub>

</div>

| Local Workspace | Lip Tracking & Transcript |
| :---: | :---: |
| <img src="website/public/assets/screenshots/studio-home.png" alt="Visema Studio Workspace" width="420" /> | <img src="website/public/assets/screenshots/studio-result.png" alt="Lip Landmark Tracking and Transcript" width="420" /> |

| Processing Pipeline | Synchronized Playback |
| :---: | :---: |
| <img src="website/public/assets/screenshots/studio-processing.png" alt="Visema Studio Processing" width="420" /> | <img src="website/public/assets/screenshots/studio-playback.png" alt="Synchronized Playback and Captions" width="420" /> |

---

## Key Capabilities

- **End-to-End Visual Speech Pipeline**: Combines a 3D/2D ResNet visual frontend, a 12-block Conformer encoder (`d=768`, `12` heads), and a hybrid Transformer decoder + CTC prefix scorer (`5,049` subword vocabulary).
- **Single-Pass Affine Mouth Alignment**: Detects facial landmarks with MediaPipe, interpolates and smooths landmark trajectories, and warps faces directly to `96×96` mouth crops (`88×88` normalized input) in a single resampling pass.
- **Privacy-First Local Execution**: Processes only the video stream (`25` fps), ignores audio, never phones home, and never downloads external assets automatically.
- **Dual-Decoder Late Fusion**: Optional `Fusion` mode rescores candidate hypotheses across two checkpoints or custom decoder plugins (see **[docs/fusion.md](docs/fusion.md)**).
- **Built-in Evaluation & Adaptation**: `visema-dataset` provides speaker-disjoint WER evaluation and lightweight output-projection adaptation saved to `.safetensors`.
- **Standalone Windows Desktop App**: `Visema-Studio.exe` bundles the React/FastAPI Studio UI, weights, tokenizer, Python runtime, and FFmpeg into one executable.

---

## Repository Structure

```text
Visema-1/
├── .github/workflows/test.yml   # CI build, release check, and unit tests
├── docs/
│   ├── images/                  # Repository logo & model card banner
│   ├── architecture.md          # In-depth neural architecture, tensor shapes & math
│   ├── assets.md                # Runtime asset layout & integrity verification
│   ├── fusion.md                # Dual-decoder late fusion & plugin protocol
│   └── reproducing.md           # WER evaluation, adaptation, training & extensions
├── src/visema/
│   ├── __init__.py              # Public exports (Visema, Visema1, ROOT, WEIGHTS)
│   ├── __main__.py              # `python -m visema` entrypoint
│   ├── assets.py                # VISEMA_HOME asset path resolution
│   ├── cli.py                   # `visema` command-line interface
│   ├── dataset.py               # `visema-dataset` evaluation & adaptation CLI
│   ├── fusion.py                # Dual-decoder candidate proposal & log-prob rescoring
│   ├── inference.py             # Visema1 inference engine & beam search
│   ├── model.py                 # Visema network wrapper & vocabulary loader
│   ├── video.py                 # PyAV 25 fps decoding, MediaPipe tracking & alignment
│   └── nn/                      # Core neural modules (Conformer, Transformer, CTC, BeamSearch)
│       ├── batch_beam_search.py
│       ├── beam_search.py
│       ├── ctc_prefix_score.py
│       ├── e2e_common.py
│       ├── scorer_interface.py
│       ├── scorers/
│       └── backend/             # frontend/, encoder/, decoder/, transformer/, conformer_asr.py, ctc.py, utils.py
├── studio/                      # Visema Studio WebUI (React + FastAPI) & Windows desktop EXE builder
├── website/                     # Official Visema-1 landing page & GitHub Pages source
├── tests/test_source.py         # Asset-free unit tests
├── tools/check_release.py       # Wheel & source archive hygiene verifier
├── CODE_OF_CONDUCT.md           # Contributor Covenant v2.1
├── CONTRIBUTING.md              # Development & release guidelines
├── ETHICS.md                    # Ethical Use & Responsible AI Guidelines
├── LICENSE                      # Apache License 2.0
├── NOTICE                       # Copyright & distribution notices
├── PRIVACY.md                   # Biometric & local-processing privacy guidelines
├── SECURITY.md                  # Vulnerability reporting & trust boundaries
└── pyproject.toml               # Package metadata & dependencies
```

---

## Technical Overview

1. **Video & Mouth Extraction (`visema.video`)**: Resamples video to `25` fps via PyAV's FFmpeg filter graph, detects the largest face with MediaPipe, smooths landmark tracks across frames, and warps to `96×96` grayscale mouth regions before center-cropping to `88×88` and normalizing (`μ=0.421`, `σ=0.165`).
2. **Visual Frontend & Encoder (`visema.nn.backend`)**: A 3D+2D ResNet extracts `512`-dim per-frame visual features, projected to `768` dims and encoded by `12` Conformer blocks (`12` attention heads, `3072` FFN units, `31`-frame depthwise conv kernel).
3. **Hybrid CTC/Attention Decoding (`visema.inference`)**: A `6`-layer Transformer decoder (`0.9` weight) and CTC prefix scorer (`0.1` weight) decode `5,049` SentencePiece unigram tokens via `BatchBeamSearch` (default `beam=8`, configurable `1..40`).

For full tensor shapes, loss equations, and module details, see **[docs/architecture.md](docs/architecture.md)**.

---

## Quickstart

### Option A: Standalone Windows Desktop App (`Visema-Studio.exe`)

Download **`Visema-Studio.exe`** from the [**v1.0.0 GitHub Release**](https://github.com/harvatechs/Visema-1/releases/tag/v1.0.0) — a single standalone Windows executable bundling the Visema Studio WebUI, `Visema-1.safetensors` weights, tokenizer, landmark template, Python runtime, and FFmpeg with zero installation required.

### Option B: Python Package & CLI (Python 3.11)

#### 1. Installation

```sh
python -m venv .venv
# Activate your environment, then install:
python -m pip install -r requirements-lock.txt
python -m pip install .
```

#### 2. Configure Runtime Assets

Download the checkpoint and companion assets from [**Hugging Face**](https://huggingface.co/harvadeeplabs/Visema-1) or [**GitHub Releases**](https://github.com/harvatechs/Visema-1/releases/tag/v1.0.0) and place them in `~/.visema` (or set `VISEMA_HOME`). See **[docs/assets.md](docs/assets.md)** for exact file paths and SHA-256 verification.

```python
from huggingface_hub import snapshot_download

snapshot_download(
    repo_id="harvadeeplabs/Visema-1",
    local_dir="~/.visema",
    allow_patterns=["Visema-1.safetensors", "visema/*", "config.json"],
)
```

```sh
export VISEMA_HOME="/path/to/visema-assets"
```

```powershell
$env:VISEMA_HOME = "C:\models\visema"
```

#### 3. Command-Line Usage

```sh
visema --help
visema speaker.mp4 --json
visema mouth_crop.mp4 --cropped --beam 8
visema speaker.mp4 --fusion --json
```

#### 4. Python API

```python
from visema import Visema1

engine = Visema1(device="cpu", beam=8)
result = engine.transcribe("speaker.mp4")
print(result["text"])
```

---

## Evaluation, Adaptation & Reproducing Results

Prepare a speaker-disjoint UTF-8 JSONL manifest (`video`, `text`, optional `cropped`):

```json
{"video": "clips/one.mp4", "text": "HELLO WORLD", "cropped": false}
```

Run Word Error Rate (WER) evaluation or adapt the CTC and decoder output projections:

```sh
visema-dataset evaluate evaluation.jsonl
visema-dataset adapt training.jsonl --output adapted.safetensors --epochs 3 --lr 1e-5
visema-dataset evaluate evaluation.jsonl --weights adapted.safetensors
```

See **[docs/reproducing.md](docs/reproducing.md)** for full training-from-scratch and enhancement instructions.

---

## Roadmap

We are actively evolving Visema from a research release into an open assistive-technology ecosystem:

| Milestone | Status | Description |
|---|---|---|
| **Visema-1 (Public Beta)** | Released | Open-source VSR pipeline, `250.4M`-parameter Conformer/Transformer model, Visema Studio WebUI, and standalone `Visema-Studio.exe`. |
| **Visema-1.5 (Stable Release)** | Upcoming | Next-generation stable model targeting **87%–94% accuracy** (internal benchmarks), accompanied by the full training dataset, reproducible training recipes, and expanded evaluations. |
| **Visema-Live** | In Development | Real-time, ultra-low-latency (*absolute latency*) visual speech recognition model engineered for live captioning and streaming edge inference. |
| **VisemaWare (Open Hardware)** | In Development | An open, easy-to-use smart glasses / specs wearable designed to assist individuals with hearing impairment through real-time visual speech captioning. |
| **Lie Detection Algorithm** | Experimental Research | Research-based exclusive experiment exploring a **non-neural** statistical/kinematic model for micro-expression and lip-motion analysis. |
| **Distance Amplifier** | Experimental Research | Optical and algorithmic research module for enhancing low-resolution, long-range facial and lip-region capture prior to alignment. |
| **Ongoing R&D** | Active | Continuous research into multilingual viseme spaces, low-power edge quantization, real-time VAD/lip-boundary segmentation, and multimodal fusion. |

---

## Model Card Summary

| Field | Value |
|---|---|
| Release Stage | **Public Beta** (research & educational preview) |
| Parameters | `250,383,410` (`767` tensors in `Visema-1.safetensors`) |
| Architecture | 3D/2D ResNet frontend + 12-block Conformer (`d=768`, 12 heads) + 6-block Transformer decoder + CTC (`5,049` vocab) |
| Input / Modality | Video-only (`25` fps, `88×88` grayscale mouth crop, audio streams ignored) |
| Training Corpus | *Full dataset & docs launching with Visema-1.5* (see [NOTICE](NOTICE)) |
| Published WER Benchmarks | *Not yet published* — run `visema-dataset evaluate` to measure (see [docs/reproducing.md](docs/reproducing.md)) |
| Checksums & Integrity | Verified SHA-256 hashes listed in [docs/assets.md](docs/assets.md) |
| Hugging Face | [harvadeeplabs/Visema-1](https://huggingface.co/harvadeeplabs/Visema-1) |
| Maintainer Contact | `heyharva@gmail.com` |

## Ethics, Privacy, Security & Community

- **Responsible Use (Non-Binding)**: Read **[ETHICS.md](ETHICS.md)** for recommended uses, discouraged applications, and technical limitations.
- **Privacy**: 100% local execution, audio-ignoring video pipeline, zero telemetry. Read **[PRIVACY.md](PRIVACY.md)**.
- **Security**: Safe `safetensors` weight loading and strict plugin trust boundaries. Report issues to `heyharva@gmail.com` or via Security Advisories. Read **[SECURITY.md](SECURITY.md)**.
- **Community & Contributing**: Follow our **[Code of Conduct](CODE_OF_CONDUCT.md)** and **[Contributing Guide](CONTRIBUTING.md)**.

## License & Attribution

Visema-1 source code is licensed under the **Apache License, Version 2.0** ([LICENSE](LICENSE)). Third-party architectural attributions (ESPnet, Auto-AVSR) and runtime asset provenance notices are documented in **[NOTICE](NOTICE)**. Our [Ethical Use & Responsible AI Guidelines](ETHICS.md) are non-binding recommendations and do not add legal restrictions to the Apache-2.0 license.

---

> ### Public Beta Notice
>
> **Visema-1 is currently in Public Beta.** This release is provided primarily to help researchers, developers, and enthusiasts understand the underlying visual speech recognition logic, architecture, and decoding algorithm — **rather than for production or commercial deployment**. The current training dataset and beta checkpoint are not yet strong enough to sustain commercial-grade reliability.
>
> Please stay tuned for our next stable release, **Visema-1.5**, which targets **87%–94% accuracy** *(per internal benchmarks)* and will launch soon with the **complete training dataset**, documentation, and upgraded weights.

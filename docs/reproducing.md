# Reproducing, Evaluation, Adaptation & Enhancement

This guide covers evaluating Visema-1, adapting it to domain-specific speakers or vocabularies, training from scratch, and extending the codebase.

## 1. Dataset Manifest Format

`visema-dataset` expects a UTF-8 JSONL manifest where each line is a JSON object with `video`, `text`, and optional `cropped` (`false` by default). Video paths are resolved relative to the manifest directory.

```json
{"video": "clips/speaker01_001.mp4", "text": "HELLO WORLD", "cropped": false}
{"video": "clips/speaker01_002.mp4", "text": "VISUAL SPEECH RECOGNITION", "cropped": true}
```

> **Speaker-Disjoint Rule**: Always keep speakers strictly disjoint between adaptation/training manifests and evaluation manifests to avoid speaker-memorization leakage.

## 2. Reproducing Word Error Rate (WER) Evaluation

```sh
visema-dataset evaluate evaluation.jsonl --device cpu --beam 8
```

- Reference transcripts are stripped and uppercased; punctuation is preserved.
- Each sample emits a JSON line with `path`, `reference`, `prediction`, and `edits` (word-level Levenshtein distance).
- The final summary line reports `errors`, `words`, and `wer = errors / words`.

### Published Benchmark Status

No official Word Error Rate (WER) numbers are published in this repository yet. Before announcing benchmark scores for `Visema-1.safetensors`, evaluate on a documented, speaker-disjoint dataset and record:

| Dataset Split | Speakers / Clips | Beam | Device | WER | Notes |
|---|---:|---:|---|---:|---|
| *TBD (e.g., LRS3 test)* | *TBD* | `8` | *TBD* | *TBD* | *Confirm dataset license & training-set disjointness* |

## 3. Domain & Speaker Adaptation

`visema-dataset adapt` performs lightweight fine-tuning by freezing the visual ResNet frontend and 12-layer Conformer encoder, updating only `model.ctc.ctc_lo` and `model.decoder.output_layer` with AdamW and gradient norm clipping (`1.0`).

```sh
visema-dataset adapt training.jsonl --output adapted.safetensors --epochs 3 --lr 1e-5
visema-dataset evaluate evaluation.jsonl --weights adapted.safetensors
```

Constraints enforced by `adapt`:
- Each training clip must be `≤ 20` seconds.
- Transcripts must tokenize cleanly without `<unk>` (ID `1`) and satisfy CTC length bounds (`len(ids) + repeats ≤ len(video)`).
- Output is saved as a clean `.safetensors` checkpoint with adaptation metadata (`adaptation`, `steps`).

## 4. Training `Visema` From Scratch

You can instantiate an uninitialized `Visema` network directly in PyTorch for full end-to-end training:

```python
import torch
from visema import Visema

model = Visema(units="path/to/units.txt")
video = torch.rand(2, 50, 1, 88, 88)       # [batch, frames, 1, 88, 88]
lengths = torch.tensor([50, 42])           # valid frame count per sample
labels = torch.tensor([[2, 3, 4], [2, -1, -1]])  # padded with -1

loss, loss_ctc, loss_att, token_acc = model(video, lengths, labels)
loss.backward()
```

## 5. Enhancing Visema-1

Common extension points:
- **Custom Second-Stage Rescoring**: Implement `propose(video)` and `score(texts, state)` and pass your decoder to `visema.fusion.Fusion(secondary=...)` (see [fusion.md](fusion.md)).
- **Windowing & VAD**: `visema.video.segments` yields fixed `seconds` windows (`1..20`). Integrating voice-activity or lip-movement boundary detection before calling `Visema1.recognize(tensor)` avoids mid-word splits.
- **GPU Execution**: Pass `--device cuda` or `Visema1(device="cuda")` for accelerated inference and adaptation.

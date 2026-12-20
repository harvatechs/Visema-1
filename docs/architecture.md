# Visema-1 Architecture

Visema-1 is a ~250.4M-parameter (`250,383,410` parameters) end-to-end visual speech recognition (VSR) model that maps silent, single-speaker mouth-region video directly to subword text transcripts.

## End-to-End Pipeline

```
Input Video (any FPS, RGB)
  │
  ▼  PyAV / FFmpeg timestamp-aware fps filter
25 FPS RGB Frames
  │
  ├─[--cropped]──▶ Grayscale resize to 96×96
  │
  └─[full face]──▶ MediaPipe FaceDetection (models 1 & 0)
                   └─▶ Temporal interpolation + smoothing (radius ≤ 6)
                   └─▶ Single-pass LMEDS affine warp to 96×96 mouth ROI
  │
  ▼  Center crop 88×88, scale /255, normalize (μ=0.421, σ=0.165)
Tensor [B, T, 1, 88, 88]
  │
  ▼  Visual Frontend (visema.nn.backend.frontend.resnet.video_resnet)
  │  3D Conv + 2D ResNet backbone
Tensor [B, T, 512]
  │
  ▼  Linear Projection (512 → 768)
Tensor [B, T, 768]
  │
  ▼  Conformer Encoder (visema.nn.backend.encoder.conformer_encoder.ConformerEncoder)
  │  12 blocks · d_model=768 · 12 heads · FFN=3072 · DWConv kernel=31
Encoded Features [B, T, 768]
  │
  ├──▶ CTC Branch (visema.nn.backend.ctc.CTC) ──────────────────┐
  │    Linear(768 → 5049) · weight 0.1                          │
  │                                                             ▼
  └──▶ Transformer Decoder (TransformerDecoder) ──▶ Joint BatchBeamSearch
       6 blocks · d_model=768 · 12 heads · FFN=3072             (0.9 Att + 0.1 CTC)
       weight 0.9 · vocab=5049
```

## Module Breakdown

| Component | Module | Key Hyperparameters |
|---|---|---|
| Visual Frontend | `visema.nn.backend.frontend.resnet` | 3D spatiotemporal stem + ResNet stages → `512` dims |
| Encoder Projection | `visema.nn.backend.conformer_asr.E2E.proj_encoder` | `Linear(512, 768)` |
| Conformer Encoder | `visema.nn.backend.encoder.conformer_encoder` | `12` blocks, `attention_dim=768`, `attention_heads=12`, `linear_units=3072`, `cnn_module_kernel=31` |
| Transformer Decoder | `visema.nn.backend.decoder.transformer_decoder` | `6` blocks, `attention_dim=768`, `attention_heads=12`, `linear_units=3072`, `odim=5049` |
| CTC Head | `visema.nn.backend.ctc` | `Linear(768, 5049)`, dropout `0.1` |
| Beam Search | `visema.nn.batch_beam_search` | Joint attention (`0.9`) + CTC prefix (`0.1`), default `beam=8` (range `1..40`) |

## Video Preprocessing & Alignment (`visema.video`)

1. **Frame Extraction (`frames`)**: Uses PyAV's FFmpeg `fps=25` filter graph, flushing buffered frames at stream end. Audio streams are never decoded.
2. **Face Detection (`detect`)**: Runs MediaPipe `FaceDetection` (`model_selection=1` falling back to `0`) on frames downscaled to `max(H, W) ≤ 640`, selecting the largest bounding box by area. Segments with detections in fewer than 50% of frames raise `ValueError`.
3. **Single-Pass Alignment (`align`)**: Linearly interpolates missing landmark tracks, applies a symmetric temporal moving average (window radius up to 6 frames), and estimates a partial affine transform (`cv2.estimateAffinePartial2D` with `cv2.LMEDS`) against the 4-point target derived from the 68-point mean face template. Face alignment and mouth-center translation (`48, 48`) are combined into a single `cv2.warpAffine` call to avoid double-resampling blur.
4. **Normalization (`normalize`)**: Center-crops `96×96` grayscale frames to `88×88`, converts to `float32`, scales by `1/255`, and normalizes with mean `0.421` and standard deviation `0.165`.

## Vocabulary & Tokenization

- Index `0`: `<blank>` (CTC blank)
- Indices `1..5047`: `5,047` SentencePiece unigram subword pieces from `unigram5000_units.txt` (with `<unk>` at index `1`)
- Index `5048`: shared `<sos>` / `<eos>` symbol (`odim = 5049`)

## Training Objective

`Visema.forward(x, lengths, label)` computes a joint CTC/Attention loss with label smoothing (`0.1`, `ignore_id=-1`):

$$\mathcal{L} = 0.1\,\mathcal{L}_{\text{CTC}} + 0.9\,\mathcal{L}_{\text{Attention}}$$

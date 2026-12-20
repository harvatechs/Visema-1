# Dual-Decoder Late Fusion

Visema-1 supports optional late fusion (`visema.fusion.Fusion`) to combine candidate hypotheses and log-probability scores from a primary `Visema1` recognizer and a secondary decoder.

## Using a Second Visema Checkpoint

For two compatible checkpoints sharing the same vocabulary, set `VISEMA_SECONDARY` to the second `.safetensors` file and pass `--fusion`:

```sh
visema speaker.mp4 --fusion --json
```

Beam width defaults to `4` per decoder in fusion mode. The primary search uses `0.9` attention and `0.1` CTC. Both decoders score every unique candidate using their own tokenization (including `<eos>`), and a weighted average of mean token log probabilities selects the winner (`(1 - alpha) * primary + alpha * secondary`, default `alpha=0.5`).

## Custom Decoder Protocol

For a decoder with a different vocabulary or architecture, pass an object to `Fusion(secondary=decoder)` implementing:

- `parameters` (`int`): total parameter count for reporting.
- `propose(video) -> (texts, state)`: given a normalized `[T, 1, 88, 88]` tensor on the engine device, returns a non-empty list of candidate strings and an opaque encoded state.
- `score(texts, state) -> Tensor`: returns a 1D finite tensor of mean token log probabilities (one per string, in order) on the same device.

For CLI usage, set `VISEMA_PLUGIN` to a trusted installed module exposing `create_decoder(device, beam)`. Do not set both `VISEMA_PLUGIN` and `VISEMA_SECONDARY`.

> **Security Note**: `VISEMA_PLUGIN` imports and executes Python code. Configure it only in trusted environments.

`Fusion.analyze(video)` returns `primary`, `secondary`, `fusion`, `candidates`, and `timings` fields.

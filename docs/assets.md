# Runtime Assets

`VISEMA_HOME` is read at import time and defaults to `~/.visema`.

| Relative Path | Size (bytes) | SHA-256 | Purpose |
|---|---:|---|---|
| `Visema-1.safetensors` | `1,001,732,264` | `5622541BDD2CC53FFEE3D93F411EB1575112D7DE3609975336175862E7D60F72` | Primary model weights (`safetensors`), metadata `model_name="Visema-1"`, `parameters="250383410"`, `license="Apache-2.0"` |
| `visema/unigram5000_units.txt` | `78,825` | `FEA5A871E8754A2714CA9731BB1446AB65A3983419C1FF88CBF914786605AC20` | UTF-8 subword piece and integer ID per line (`5,047` pieces), sequential from `1`, `<unk>` first |
| `visema/unigram5000.model` | `327,113` | `2C1D648CCF5FDCE6612ECBEA2FFBD1CAB5AABC90458781186175C3911C4BDB1E` | Matching SentencePiece tokenizer for rescoring and adaptation |
| `visema/20words_mean_face.npy` | `1,168` | `DBF68B2044171E1160716DF7C53E8BBFAA0EE8C61FB41171D04CB6092BB81422` | Numeric `68 × 2` landmark template in 256-pixel coordinates for full-face alignment |

## Provenance & Verification

- Verify local checksums before running inference:
  ```powershell
  Get-FileHash -Algorithm SHA256 Visema-1.safetensors, visema\unigram5000_units.txt, visema\unigram5000.model, visema\20words_mean_face.npy
  ```
  ```sh
  sha256sum Visema-1.safetensors visema/unigram5000_units.txt visema/unigram5000.model visema/20words_mean_face.npy
  ```
- Checkpoints must match the `Visema` topology and token ordering (`5,047` listed pieces, `<blank>` at `0`, shared `<sos>`/`<eos>` at `5,048`).
- `strict=True` loading catches tensor shape mismatches but cannot detect permuted vocabulary rows. Always verify SHA-256 checksums and provenance before loading external weights.
- Override the primary checkpoint path with `--weights` or `Visema1(weights=...)`.
- **Provenance notice**: Before redistributing `Visema-1.safetensors`, `unigram5000.*`, or `20words_mean_face.npy`, confirm and document upstream training-corpus and asset licensing terms (see [NOTICE](../NOTICE)).

Keep all runtime assets outside the repository. Importing or running `visema` never triggers network downloads.

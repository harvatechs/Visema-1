# Security Policy

## Reporting a Vulnerability

If you discover a security issue in Visema-1, please report it responsibly rather than opening a public issue:

- Report vulnerabilities privately using the repository's **Security Advisories** tab (`Security → Advisories → Report a vulnerability`) or by emailing **Asimov Super Intelligence Lab** at `helloharva@zohomail.in`.
- Include a clear description of the issue, reproduction steps, affected versions, and potential impact.
- We aim to acknowledge reports within 72 hours and provide a remediation timeline once verified.

## Security Design & Trust Boundaries

### Safe Weight Deserialization
- Visema-1 uses `safetensors` exclusively for model weights (`Visema-1.safetensors`), preventing arbitrary code execution vulnerabilities associated with `pickle`-based checkpoints.
- `Visema1` validates `model_name == "Visema-1"` in checkpoint metadata and enforces `strict=True` state-dictionary loading.

### Plugin & Environment Trust Boundary
- **`VISEMA_PLUGIN`**: Setting `VISEMA_PLUGIN` dynamically imports and executes the specified Python module via `importlib.import_module`. Only configure `VISEMA_PLUGIN` with trusted, locally audited modules in controlled environments.
- **`VISEMA_HOME` / `--weights` / `--secondary`**: Load weights, SentencePiece tokenizers, and `.npy` landmark templates (`allow_pickle=False`) only from trusted local directories. Verify SHA-256 checksums before use.
- **Media Inputs**: Video decoding relies on PyAV (FFmpeg) and OpenCV. When accepting untrusted user-uploaded videos in a service, run decoding inside an isolated sandbox with memory and duration limits.

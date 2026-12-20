# Privacy & Biometric Data Handling

Visema-1 processes facial video frames to extract mouth-region crops and predict text transcripts. Because facial imagery and speech transcripts are sensitive personal data, deployments must follow strict privacy-by-design practices.

## Architecture Privacy Guarantees

- **100% Local Execution**: Visema-1 runs entirely on your local CPU or GPU. No video frames, facial landmarks, audio tracks, or transcripts are transmitted to external servers.
- **Zero Telemetry & Zero Auto-Downloads**: Importing or running `visema` never initiates network requests, analytics pings, or automatic asset downloads.
- **Audio Ignored**: The video pipeline decodes only the video stream (`container.streams.video[0]`) and never reads or processes audio tracks.
- **In-Memory Frame Processing**: Aligned mouth crops (`96x96` grayscale) and normalized tensors (`[T, 1, 88, 88]`) are processed in memory and discarded after inference unless explicitly saved by the caller.

## Deployment Guidelines

1. **Informed Consent**: Obtain explicit consent from all speakers before recording or processing their video.
2. **Data Minimization**: Process only the necessary video segments and delete temporary files immediately after transcription.
3. **Speaker-Disjoint Evaluation**: Never mix speakers between training/adaptation and evaluation datasets, and anonymize manifest identifiers where possible.
4. **Access Control**: Restrict access to stored checkpoints adapted on private speaker data (`--output adapted.safetensors`), as fine-tuned weights may retain speaker-specific characteristics.

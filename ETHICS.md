# Ethical Use & Responsible AI Guidelines

> **Non-Binding Guideline Notice**: This document describes Asimov Super Intelligence Lab's recommended responsible-use principles and community norms. It is **non-binding** and does **not** add legal restrictions, field-of-use conditions, or modifications to the OSI-approved **Apache License, Version 2.0** granted in [LICENSE](LICENSE).

Visema-1 is released by **Asimov Super Intelligence Lab** to advance accessibility, assistive communication, and open scientific research in visual speech recognition. We strongly encourage every contributor, integrator, and downstream user to deploy this software for beneficial, lawful, and ethical purposes.

## Intended Beneficial Uses

- **Accessibility & Assistive Technology**: Silent-speech interfaces and real-time captioning for individuals with speech impairments, laryngectomy, or vocal-cord conditions.
- **Noisy-Environment Communication**: Improving speech understanding in high-noise industrial, medical, or public environments where audio capture is degraded.
- **Academic & Open Research**: Studying spatiotemporal visual representations, Conformer sequence modeling, and multi-modal fusion.

## Discouraged & Harmful Uses

We strongly advise **against** using Visema-1, its weights, or derivative systems for:

1. **Covert Surveillance or Non-Consensual Monitoring**: Extracting speech from video of individuals who have not given informed consent, including CCTV, hidden cameras, or remote telephoto capture.
2. **Harassment, Stalking, or Doxxing**: Analyzing private conversations or media to target, intimidate, or expose individuals.
3. **Deception, Impersonation, or Disinformation**: Generating fabricated transcripts attributed to real people or misrepresenting uncertain lip-reading outputs as verbatim legal, medical, or journalistic evidence.
4. **High-Stakes Autonomous Decisions**: Relying on unverified visual speech predictions in medical, legal, law-enforcement, or safety-critical workflows without human-in-the-loop verification.

## Technical Limitations & Accuracy Disclaimers

- Visual speech recognition is inherently ambiguous: homophenes (visually indistinguishable phonemes such as `/p/`, `/b/`, `/m/`) cannot be disambiguated from lip motion alone.
- Predictions can be inaccurate even on clear, well-lit, frontal video.
- Segmenting long videos at fixed time boundaries (default 10 seconds) can split words across windows.
- Always present outputs with appropriate uncertainty indicators and require human review before acting on any transcript.

"""Frame-level word starts via Viterbi alignment over the model's CTC posterior."""


def word_starts(logits, pieces, lookup, transcript):
    import numpy as np

    if not pieces or any(p not in lookup for p in pieces):
        return []
    tokens = [lookup[p] for p in pieces]
    labels = np.zeros(2 * len(tokens) + 1, dtype=np.int64)
    labels[1::2] = tokens
    # A repeated label must cross a blank. Other labels can skip the blank.
    skip = (labels != 0) & (labels != np.roll(labels, 2))
    skip[:2] = False
    scores = np.full(len(labels), -np.inf)
    scores[0] = 0
    history = []
    for frame in logits:
        choices = np.stack([scores, np.roll(scores, 1), np.roll(scores, 2)])
        choices[1, 0] = -np.inf
        choices[2, ~skip] = -np.inf
        history.append(choices.argmax(0))
        scores = choices.max(0) + frame[labels]
    index = len(scores) - 2 + int(scores[-1] > scores[-2])
    if not np.isfinite(scores[index]):
        return []
    starts = {}
    for i in range(len(history) - 1, -1, -1):
        if index % 2:
            starts[index // 2] = i
        index -= history[i][index]
    words = [starts[i] for i, p in enumerate(pieces) if not i or p.startswith("▁")]
    return words if len(words) == len(transcript.split()) else []


def peaks(path, frames, formats, seconds):
    """Optional audio amplitude only. Audio is never passed to the recognizer."""
    import subprocess

    import numpy as np

    try:
        output = subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-v",
                "error",
                "-protocol_whitelist",
                "file",
                "-format_whitelist",
                formats,
                "-threads",
                "2",
                "-i",
                str(path),
                "-map",
                "0:a:0",
                "-vn",
                "-sn",
                "-dn",
                "-ac",
                "1",
                "-ar",
                "8000",
                "-t",
                str(seconds),
                "-f",
                "s16le",
                "-",
            ],
            check=True,
            timeout=30,
            stderr=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
        return []
    samples = np.frombuffer(output.stdout, dtype="<i2").astype(np.float32)
    if not samples.size or np.abs(samples).max() < 10:
        return []
    samples = np.pad(samples[: frames * 320], (0, max(0, frames * 320 - len(samples))))
    return np.abs(samples).reshape(frames, 320).max(1).astype(int).tolist()

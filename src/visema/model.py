"""Visema visual encoder and sequence model."""
from pathlib import Path
import torch
from .assets import ROOT
from .nn.backend.conformer_asr import E2E


class Visema(E2E):
    """Video ResNet, Conformer encoder and joint CTC/attention recognizer."""

    def __init__(self, units=ROOT / "unigram5000_units.txt"):
        lines = Path(units).read_text(encoding="utf8").splitlines()
        tokens = ["<blank>"]
        for line in lines:
            piece, index = line.split()
            if int(index) != len(tokens):
                raise ValueError("Invalid token ordering")
            tokens.append(piece)
        tokens.append("<eos>")
        super().__init__(len(tokens), "video")
        self.tokens = tokens

    def encode_video(self, video):
        if video.ndim != 4 or video.shape[1:] != (1, 88, 88) or not len(video):
            raise ValueError("Expected normalized [T,1,88,88] video")
        x = self.frontend(video.unsqueeze(0))
        encoded, _ = self.encoder(self.proj_encoder(x), None)
        return encoded[0]



"""Visema-1 visual speech recognition by Asimov Super Intelligence Lab."""
from pathlib import Path
from threading import Lock

import torch
from safetensors import safe_open
from safetensors.torch import load_file

from .nn.batch_beam_search import BatchBeamSearch
from .assets import WEIGHTS
from .model import Visema
from .video import FPS, segments


class Visema1:
    def __init__(self, weights=WEIGHTS, device="cpu", beam=8):
        if not 1 <= beam <= 40:
            raise ValueError("Beam width must be 1 to 40")
        if not Path(weights).is_file():
            raise FileNotFoundError(f"Missing checkpoint {weights}. Set VISEMA_HOME or pass --weights.")
        with safe_open(str(weights), framework="pt") as file:
            self.metadata = file.metadata()
        if not self.metadata or self.metadata.get("model_name") != "Visema-1":
            raise ValueError("Expected Visema-1 weights")
        self.device = torch.device(device)
        self.model = Visema()
        self.model.load_state_dict(load_file(str(weights)), strict=True, assign=True)
        self.model.to(self.device).eval()
        self.beam = beam
        self._lock = Lock()

    @torch.inference_mode()
    def recognize(self, video):
        with self._lock:
            encoded = self.model.encode_video(video.to(self.device))
            return self.proposals(encoded)[0]

    def proposals(self, encoded):
        model = self.model
        search = BatchBeamSearch(
            beam_size=self.beam, vocab_size=model.odim,
            weights={"decoder": 0.9, "ctc": 0.1},
            scorers=model.scorers(), sos=model.sos, eos=model.eos,
            token_list=model.tokens, pre_beam_score_key="decoder")
        hypotheses = search(encoded)
        if not hypotheses:
            raise RuntimeError("No completed beam hypothesis")
        texts = []
        for hypothesis in hypotheses[:self.beam]:
            ids = hypothesis.yseq.tolist()[1:]
            pieces = [model.tokens[i] for i in ids if i not in (model.blank, model.eos)]
            texts.append("".join(pieces).replace("▁", " ").replace("<space>", " ").strip())
        return texts

    def transcribe(self, path, *, cropped=False, seconds=10):
        results = []
        offset = 0
        for video in segments(path, cropped, seconds):
            end = offset + len(video)
            results.append(dict(start=offset/FPS, end=end/FPS, text=self.recognize(video)))
            offset = end
        return dict(**self.metadata, beam=self.beam, segments=results,
                    text=" ".join(s["text"] for s in results).strip())

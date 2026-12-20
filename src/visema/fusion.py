"""Late fusion for independent visual decoders with different vocabularies."""
from importlib import import_module
import os
import time
import weakref

import sentencepiece as spm
import torch
from torch.nn.utils.rnn import pad_sequence

from .assets import ROOT, WEIGHTS
from .inference import Visema1


def sequence_scores(sequences, eos, device, decode):
    """Return mean log probability per target, including the end token."""
    labels = [torch.tensor([eos, *s, eos], device=device) for s in sequences]
    batch = pad_sequence(labels, batch_first=True, padding_value=-1)
    inputs = batch[:, :-1].clamp_min(0)
    targets = batch[:, 1:]
    logits = decode(inputs).float()
    scores = logits.log_softmax(-1).gather(-1, targets.clamp_min(0).unsqueeze(-1)).squeeze(-1)
    valid = targets.ne(-1)
    result = scores.masked_fill(~valid, 0).sum(1) / valid.sum(1)
    if not torch.isfinite(result).all():
        raise ArithmeticError("Invalid sequence scores")
    return result


class VisualDecoder:
    """Adapt a Visema recognizer to the two-stage decoder interface."""

    def __init__(self, engine):
        self.engine = engine
        self.parameters = sum(p.numel() for p in engine.model.parameters())
        self.tokenizer = spm.SentencePieceProcessor(model_file=str(ROOT / "unigram5000.model"))
        self.lookup = {p: i for i, p in enumerate(engine.model.tokens)}

    def propose(self, video):
        encoded = self.engine.model.encode_video(video)
        return self.engine.proposals(encoded), encoded

    def score(self, texts, encoded):
        model = self.engine.model

        def decode(ids):
            mask = torch.ones(ids.size(1), ids.size(1), dtype=torch.bool,
                              device=ids.device).tril()[None]
            enc = encoded[None].expand(len(ids), -1, -1)
            return model.decoder(ids, mask, enc, None)[0]

        sequences = [[self.lookup.get(p, 1) for p in self.tokenizer.encode(t, out_type=str)]
                     for t in texts]
        return sequence_scores(sequences, model.eos, self.engine.device, decode)


def load_secondary(device, beam):
    plugin = os.environ.get("VISEMA_PLUGIN")
    weights = os.environ.get("VISEMA_SECONDARY")
    if bool(plugin) == bool(weights):
        raise ValueError("Set exactly one of VISEMA_SECONDARY or VISEMA_PLUGIN for fusion")
    if plugin:
        return import_module(plugin).create_decoder(device=device, beam=beam)
    return VisualDecoder(Visema1(weights, device, beam))


class Fusion(Visema1):
    def __init__(self, weights=WEIGHTS, device="cpu", beam=4, alpha=0.5, *, secondary=None):
        if not 0 < alpha < 1:
            raise ValueError("Fusion requires both branches")
        super().__init__(weights, device, beam)
        self.alpha = alpha
        self.primary = VisualDecoder(weakref.proxy(self))
        self.secondary = secondary if secondary is not None else load_secondary(self.device, beam)
        self.metadata = dict(model_name="Visema-1", architecture="Visema",
                             built_by="Asimov Super Intelligence Lab", modality="video",
                             usage=getattr(self.secondary, "usage", "See checkpoint terms"),
                             fusion="dual decoder rescoring", secondary_weight=alpha,
                             parameters=self.primary.parameters + self.secondary.parameters)

    def rescore(self, texts, encoded, memory):
        a = self.primary.score(texts, encoded)
        b = self.secondary.score(texts, memory)
        if a.shape != (len(texts),) or b.shape != a.shape or not torch.isfinite(b).all():
            raise ValueError("Invalid decoder scores")
        combined = (1 - self.alpha) * a + self.alpha * b
        return [dict(text=t, primary=x, secondary=y, joint=z) for t, (x,y,z) in
                zip(texts, torch.stack((a,b,combined), dim=1).tolist())]

    @torch.inference_mode()
    def analyze(self, video):
        def now():
            if self.device.type == "cuda":
                torch.cuda.synchronize(self.device)
            return time.perf_counter()

        with self._lock:
            start = now()
            video = video.to(self.device)
            first, encoded = self.primary.propose(video)
            middle = now()
            second, memory = self.secondary.propose(video)
            joined = now()
            if not first or not second:
                raise RuntimeError("Both decoders must produce hypotheses")
            candidates = list(dict.fromkeys([*first, *second]))
            scored = self.rescore(candidates, encoded, memory)
            winner = max(scored, key=lambda item: item["joint"])
            return dict(primary=first[0], secondary=second[0], fusion=winner["text"],
                        candidates=scored, timings=dict(primary=middle-start,
                        secondary=joined-middle, fusion=now()-start))

    def recognize(self, video):
        return self.analyze(video)["fusion"]

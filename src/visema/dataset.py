"""Evaluate labeled utterances or adapt the two output projections."""
import argparse
import json
from pathlib import Path

import sentencepiece
import torch
from safetensors.torch import save_file

from . import ROOT, WEIGHTS, Visema1
from .video import segments


def distance(reference, prediction):
    words = prediction.split()
    row = list(range(len(words) + 1))
    for word in reference.split():
        prev, row = row, [row[0] + 1]
        for j, other in enumerate(words, 1):
            row.append(min(row[-1]+1, prev[j]+1, prev[j-1]+(word != other)))
    return row[-1]


def samples(manifest):
    with manifest.open(encoding="utf-8-sig") as f:
        for line in f:
            if line.strip():
                item = json.loads(line)
                ref = item["text"].strip().upper()
                if not ref:
                    raise ValueError("Empty reference transcript")
                yield manifest.parent / item["video"], item.get("cropped", False), ref


def evaluate(engine, manifest):
    errors = words = 0
    for path, cropped, ref in samples(manifest):
        text = engine.transcribe(path, cropped=cropped)["text"]
        edits = distance(ref, text)
        print(json.dumps(dict(path=str(path), reference=ref, prediction=text, edits=edits)))
        errors += edits
        words += len(ref.split())
    if not words:
        raise ValueError("No labeled samples")
    print(json.dumps(dict(errors=errors, words=words, wer=errors/words)))


def adapt(engine, manifest, epochs, output, lr):
    if output.exists() or output.suffix != ".safetensors":
        raise ValueError("Choose a new .safetensors output path")
    model = engine.model
    model.requires_grad_(False)
    model.ctc.ctc_lo.requires_grad_(True)
    model.decoder.output_layer.requires_grad_(True)
    params = [p for p in model.parameters() if p.requires_grad]
    optimizer = torch.optim.AdamW(params, lr=lr)
    tokenizer = sentencepiece.SentencePieceProcessor(model_file=str(ROOT / "unigram5000.model"))
    lookup = {token: i for i, token in enumerate(model.tokens)}
    steps = 0
    for epoch in range(epochs):
        for path, cropped, ref in samples(manifest):
            clips = segments(path, cropped, seconds=20)
            video = next(clips)
            if next(clips, None) is not None:
                raise ValueError(f"{path} exceeds the 20-second utterance limit")
            ids = [lookup.get(piece, 1) for piece in tokenizer.encode(ref, out_type=str)]
            if not ids or 1 in ids or len(ids) + sum(a == b for a,b in zip(ids, ids[1:])) > len(video):
                raise ValueError(f"Invalid or unalignable transcript for {path}")
            optimizer.zero_grad(set_to_none=True)
            loss, *_ = model(video[None].to(engine.device), torch.tensor([len(video)]),
                             torch.tensor([ids], device=engine.device))
            if not torch.isfinite(loss):
                raise ArithmeticError("Non-finite joint loss")
            loss.backward()
            torch.nn.utils.clip_grad_norm_(params, 1.0, error_if_nonfinite=True)
            optimizer.step()
            steps += 1
            print(json.dumps(dict(epoch=epoch+1, step=steps, loss=loss.item())))
    if not steps:
        raise ValueError("No training steps")
    meta = dict(engine.metadata, adaptation="ctc_and_decoder_projections", steps=str(steps))
    save_file(model.state_dict(), str(output), metadata=meta)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["evaluate", "adapt"])
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--weights", default=WEIGHTS)
    parser.add_argument("--device", default="cpu")
    parser.add_argument("--beam", default=8, type=int)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--epochs", type=int, default=1)
    parser.add_argument("--lr", type=float, default=1e-5)
    args = parser.parse_args()
    torch.set_num_threads(min(torch.get_num_threads(), 4))
    engine = Visema1(args.weights, args.device, args.beam)
    if args.mode == "evaluate":
        evaluate(engine, args.manifest)
    elif args.output and args.lr > 0 and args.epochs > 0:
        adapt(engine, args.manifest, args.epochs, args.output, args.lr)
    else:
        parser.error("Adaptation requires --output, positive epochs and learning rate")


if __name__ == "__main__":
    main()

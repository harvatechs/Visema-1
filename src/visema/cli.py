import argparse
import json
import torch
from . import Visema1, WEIGHTS


def main():
    parser = argparse.ArgumentParser(description="Visema-1 | Asimov Super Intelligence Lab")
    parser.add_argument("video")
    parser.add_argument("--weights", default=WEIGHTS)
    parser.add_argument("--cropped", action="store_true", help="Input is an aligned mouth clip")
    parser.add_argument("--beam", type=int, default=None)
    parser.add_argument("--seconds", type=int, default=10)
    parser.add_argument("--device", default="cpu", choices=["cpu", "cuda"])
    parser.add_argument("--fusion", action="store_true",
                        help="Rescore with a second configured decoder")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    if args.beam is None:
        args.beam = 4 if args.fusion else 8
    torch.set_num_threads(min(4, torch.get_num_threads()))
    try:
        engine_type = Visema1
        if args.fusion:
            from .fusion import Fusion
            engine_type = Fusion
        engine = engine_type(args.weights, args.device, args.beam)
        result = engine.transcribe(args.video, cropped=args.cropped, seconds=args.seconds)
    except (ValueError, OSError, RuntimeError, ImportError) as exc:
        parser.exit(1, f"Visema-1: {exc}\n")
    print(json.dumps(result, ensure_ascii=False) if args.json else result["text"])


if __name__ == "__main__":
    main()

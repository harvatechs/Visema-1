import math
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import numpy as np
import torch

from visema import Visema, Visema1
from visema.dataset import distance
from visema.fusion import Fusion, sequence_scores
from visema.video import FPS, align, normalize, segments


class SourceTests(unittest.TestCase):
    def test_normalization(self):
        frames = np.arange(96 * 96, dtype=np.uint8).reshape(1, 96, 96)
        expected = (frames[:, 4:-4, 4:-4].astype(np.float32) / 255 - .421) / .165
        video = normalize(frames)
        self.assertEqual(video.shape, (1, 1, 88, 88))
        np.testing.assert_allclose(video[:, 0].numpy(), expected, atol=1e-6)

    def test_edit_distance(self):
        self.assertEqual(distance("A B C", "A X B C"), 1)
        self.assertEqual(distance("A B C", "C"), 2)
        self.assertEqual(distance("A B C", "A X C"), 1)

    def test_bad_input(self):
        with self.assertRaises(ValueError):
            list(segments("missing.mp4", seconds=0))
        with self.assertRaises(ValueError):
            normalize([np.zeros((64,64), dtype=np.uint8)])
        with self.assertRaises(ValueError):
            Fusion(alpha=1)
        with self.assertRaises(ValueError):
            Visema1(beam=0)
        with self.assertRaises(FileNotFoundError):
            Visema1("missing.safetensors")

    def test_invalid_vocabulary(self):
        with TemporaryDirectory() as folder:
            units = Path(folder)/"units.txt"
            units.write_text("<unk> 1\nA 3\n", encoding="utf8")
            with self.assertRaisesRegex(ValueError, "ordering"):
                Visema(units=units)

    def test_batched_scores_ignore_padding(self):
        decoder = torch.nn.Embedding(5, 5)
        sequences = [[1], [3, 2, 3]]
        scores = sequence_scores(sequences, 4, "cpu", decoder)
        for i, seq in enumerate(sequences):
            target = torch.tensor(seq + [4])
            logits = decoder(torch.tensor([4] + seq))
            expected = -torch.nn.functional.cross_entropy(logits, target)
            torch.testing.assert_close(scores[i], expected)

    def test_network_without_private_assets(self):
        torch.set_num_threads(2)
        with TemporaryDirectory() as folder:
            units = Path(folder)/"units.txt"
            units.write_text("<unk> 1\nA 2\nB 3\n", encoding="utf8")
            model = Visema(units).eval()
            with torch.inference_mode():
                clip = torch.rand(1, 8, 1, 88, 88)
                loss, ctc, attention, accuracy = model(clip, torch.tensor([8]), torch.tensor([[2,3]]))
                self.assertTrue(all(math.isfinite(x) for x in (loss, ctc, attention, accuracy)))
                torch.testing.assert_close(loss, .1*ctc+.9*attention)

    def test_align_interpolates_and_rejects_sparse_faces(self):
        mean = np.zeros((68, 2), dtype=np.float32)
        mean[36:42] = [80.0, 90.0]
        mean[42:48] = [176.0, 90.0]
        mean[31:36] = [128.0, 140.0]
        mean[48:68] = [128.0, 190.0]
        valid_pts = np.array([[80.0, 90.0], [176.0, 90.0], [128.0, 140.0], [128.0, 190.0]], dtype=np.float32)
        images = [np.zeros((256, 256), dtype=np.uint8) for _ in range(4)]

        with patch("visema.video.np.load", return_value=mean):
            with self.assertRaisesRegex(ValueError, "fewer than half"):
                list(align(images, [valid_pts, None, None, None]))

            crops = list(align(images, [valid_pts, None, valid_pts, valid_pts]))
            self.assertEqual(len(crops), 4)
            self.assertTrue(all(crop.shape == (96, 96) for crop in crops))

    def test_segments_cropped_chunking(self):
        synthetic = [np.full((96, 96, 3), i, dtype=np.uint8) for i in range(FPS + 5)]
        with patch("visema.video.frames", return_value=iter(synthetic)):
            chunks = list(segments("unused.mp4", cropped=True, seconds=1))
        self.assertEqual([tuple(c.shape) for c in chunks], [(FPS, 1, 88, 88), (5, 1, 88, 88)])

    def test_transcribe_joins_segments_and_offsets(self):
        engine = Visema1.__new__(Visema1)
        engine.metadata = {"model_name": "Visema-1"}
        engine.beam = 8
        fake_segments = [torch.zeros(FPS, 1, 88, 88), torch.zeros(FPS // 2, 1, 88, 88)]
        with patch("visema.inference.segments", return_value=iter(fake_segments)):
            with patch.object(engine, "recognize", side_effect=["HELLO", "WORLD"]):
                out = engine.transcribe("unused.mp4", cropped=True, seconds=1)
        self.assertEqual(out["model_name"], "Visema-1")
        self.assertEqual(out["beam"], 8)
        self.assertEqual(out["text"], "HELLO WORLD")
        self.assertEqual(len(out["segments"]), 2)
        self.assertAlmostEqual(out["segments"][0]["start"], 0.0)
        self.assertAlmostEqual(out["segments"][0]["end"], 1.0)
        self.assertAlmostEqual(out["segments"][1]["start"], 1.0)
        self.assertAlmostEqual(out["segments"][1]["end"], 1.0 + (FPS // 2) / FPS)

    def test_cli_help(self):
        proc = subprocess.run(
            [sys.executable, "-m", "visema", "--help"],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, msg=proc.stderr)
        self.assertIn("Visema-1", proc.stdout)

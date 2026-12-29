"""Estimate seamless relative inverse depth for a 2:1 equirectangular image."""
import argparse
import hashlib
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image
from scipy.ndimage import gaussian_filter

MODEL_SHA256 = "afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c"
# Depth Anything uses 14-pixel patches.
HEIGHT, WIDTH = 518, 1036


def estimate(session, image):
    if image.width != 2 * image.height:
        raise ValueError("Expected a 2:1 equirectangular panorama")
    rgb = image.convert("RGB").resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
    x = np.array(rgb, dtype=np.float32) / 255
    x -= [0.485, 0.456, 0.406]
    x /= [0.229, 0.224, 0.225]
    x = x.transpose(2, 0, 1)[None]
    # Keep the whole scene in view while moving the cut to four meridians.
    # Taper the predictions to zero at each cut and undo the roll.
    weight = np.sin(np.pi * (np.arange(WIDTH) + 0.5) / WIDTH) ** 4
    depth = np.zeros((HEIGHT, WIDTH))
    weights = np.zeros(WIDTH)
    for shift in range(0, WIDTH, WIDTH // 4):
        pixels = np.ascontiguousarray(np.roll(x, shift, axis=-1))
        pred = session.run(None, {session.get_inputs()[0].name: pixels})[0].squeeze()
        lo, hi = np.percentile(pred, (2, 98))
        pred = (pred - lo) / max(hi - lo, 1e-6)
        depth += np.roll(pred * weight, -shift, axis=1)
        weights += np.roll(weight, -shift)
    depth = np.clip(depth / weights, 0, 1)
    depth = gaussian_filter(depth, 1, mode=("nearest", "wrap"))
    # At either pole all longitudes converge to a single point.
    fade = np.linspace(0, 1, 18)[:, None]
    fade = fade * fade * (3 - 2 * fade)
    for pole in (depth[:18], depth[::-1][:18]):
        pole[:] = fade * pole + (1 - fade) * np.median(pole[:3])

    return Image.fromarray(np.rint(255 * depth).astype(np.uint8))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument("images", type=Path, nargs="+")
    args = parser.parse_args()
    if hashlib.sha256(args.model.read_bytes()).hexdigest() != MODEL_SHA256:
        parser.error("Unexpected model checksum. See tools/depth.md.")
    session = ort.InferenceSession(str(args.model), providers=["CPUExecutionProvider"])
    for path in args.images:
        dest = path.with_name(path.stem + "-depth.png")
        with Image.open(path) as image:
            estimate(session, image).save(dest)
        print(dest, flush=True)


if __name__ == "__main__":
    main()

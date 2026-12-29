# Regenerate panorama depth maps

This optional offline step uses [Depth Anything V2 Small](https://huggingface.co/depth-anything/Depth-Anything-V2-Small) via the [ONNX Community conversion](https://huggingface.co/onnx-community/depth-anything-v2-small) (Apache 2.0). The editor itself needs neither the model nor Python.

Run from the repository root with Python 3.9–3.12. The script checks the model checksum and overwrites the matching `*-depth.png` files.

```sh
dir=$(mktemp -d)
python3 -m venv "$dir/env"
"$dir/env/bin/pip" install numpy==2.0.2 scipy==1.13.1 pillow==11.3.0 onnxruntime==1.19.2
curl -fL https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model.onnx -o "$dir/model.onnx"
"$dir/env/bin/python" tools/depth.py "$dir/model.onnx" assets/tide.webp assets/ember.webp assets/reef.webp assets/dune.webp
```

Each 1036 × 518 grayscale map blends four estimates of the full panorama with the longitude seam in different positions. A circular blur smooths small variations, and the top and bottom rows converge to a single value at each pole. Brighter pixels indicate nearer surfaces. These estimates encode relative depth within each world. Reflections, empty skies, occlusions and distorted areas near the poles can be ambiguous.

# Material and lighting update

[Compare the same four viewpoints before and after](comparison.jpg).

The Orrery has graduated brass with separate sky and core reflections, porous veined stone, wet steps, rushes and a shaded cloud layer. In Lantern Quay, the lights behind the window lattice shift with the viewer. Wet lacquer catches the light and steam rises along the canals. Porcelain Sea has glazed relief, refracted light, shafts and depth-dependent color. Ochre Vale has stratified rock, fine sand ridges, grass and a reflective oasis.

## Rendering budget

- A 32³ scalar noise lattice is generated in memory and mipmapped. Material detail fades as it becomes smaller than a pixel.
- After two draws with an unchanged shape, WebGL transform feedback stores static vertex positions and attributes on the GPU. Animated groups still run their geometry shaders. Part edits apply after lookup. Editing Geometry or Shared code disables this optimization so custom animations remain live.
- The color buffer carries approximate logarithmic view depth in its alpha channel. The bloom pass uses it for local contact shading and samples the shadow map along view rays for sunlight in dust or water. These estimates run at one quarter of the viewport width and height.
- The main scene and waves update every frame. When the camera and settings allow it, water reuses a reflected view for up to 1/24 second of scene time, projecting back into the previous camera. Larger moves, edits and viewpoint changes refresh the reflection immediately. Fast motion can reveal small differences in the reflected and direct views.
- These are real-time approximations. Screen-space contact shadows can miss hidden surfaces. Scattering uses a small number of light samples. The orb uses an analytic reflection of nearby terrain and the ring.

## Performance check

Mean milliseconds per rendered frame at 1920 × 1080 on an Apple M4 with Chrome 159 and ANGLE Metal. Lower is faster. The comparison uses the same camera path, animation time, default look, 4× MSAA and 2048² shadow map in both versions. The editing run changes the first shape parameter on every frame.

| World | Flight before | Flight after | Editing before | Editing after |
|---|---:|---:|---:|---:|
| The Orrery | 3.04 | 2.61 | 3.24 | 3.20 |
| Lantern Quay | 2.41 | 2.43 | 2.64 | 2.82 |
| Porcelain Sea | 4.54 | 3.98 | 4.70 | 4.44 |
| Ochre Vale | 4.30 | 3.02 | 4.42 | 3.70 |

The test synchronizes each batch of six draws with a one-pixel readback. It includes submission and GPU work, excludes initial compilation and warm-up, and measures throughput independently of display refresh. Each world runs in before/after/after/before order, with 36 warm-up and 180 measured frames per run. Results depend on device, camera position, code and background activity. Geometry caching also uses extra GPU memory.

### Reproduce

Install the test dependencies with `npm ci`. Use an installed Chrome with hardware acceleration.

```sh
baseline=$(mktemp -d)
git archive 450c673 proc | tar -x -C "$baseline"
node tools/benchmark.mjs "$baseline"
EDIT=1 node tools/benchmark.mjs "$baseline"
```

The report also lists the 95th percentile of six-frame batch means. Single-frame spikes can exceed that figure. The optional `TIMER=1` mode uses the WebGL timer query extension. Its timing can differ substantially from synchronized wall time.

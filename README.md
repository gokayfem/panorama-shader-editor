# Atelier 3D · Procedural world editor

[**Open the editor →**](https://gokayfem.github.io/panorama-shader-editor/?world=tide)

Fly through four worlds built in GLSL. Click a structure to move it. Change the geometry of a whole city with a slider, or rewrite the vertex shader while you're inside it.

[![The brass rings change size and tilt as the camera circles the orrery](docs/shape.gif)](https://gokayfem.github.io/panorama-shader-editor/?world=tide)

**Try it in 30 seconds.** Open **Shape** and change **Sphere radius**. Press **V** to see it from the side. Select **Clay** to inspect the geometry, then click the rings and move the armillary across the lagoon. The shadows and reflection follow.

[Compare the lighting and materials before and after](docs/comparison.jpg) · [Renderer changes and 1080p benchmark](docs/rendering.md)

## Explore

![The observatory, lantern city, porcelain reef and desert, rendered by the procedural engine](docs/worlds.jpg)

| World | Geometry to change | Source |
|---|---|---|
| [The Orrery](https://gokayfem.github.io/panorama-shader-editor/?world=tide) | Rotate graduated brass bands, tilt the axis and raise the surrounding colonnades. | [tide.js](proc/scenes/tide.js) |
| [Lantern Quay](https://gokayfem.github.io/panorama-shader-editor/?world=ember) | Raise the canal bridges, curl the eaves and change the height of each storey. | [ember.js](proc/scenes/ember.js) |
| [Porcelain Sea](https://gokayfem.github.io/panorama-shader-editor/?world=reef) | Grow coral, resize spiral shells, lift the vaults and change the cobalt glaze. | [reef.js](proc/scenes/reef.js) |
| [Ochre Vale](https://gokayfem.github.io/panorama-shader-editor/?world=dune) | Turn a monumental ring, resize its floating orb and reshape dunes around an oasis. | [dune.js](proc/scenes/dune.js) |

Every world has three viewpoints and seven looks. **Clay** replaces surface colors with neutral lighting on the geometry. **Gold leaf**, **Blueprint**, **Woodcut**, **Risograph** and **Moonlight** reinterpret the rendered scene. **Atelier** shows each world's own materials.

## Controls

[![Lantern Quay in the editor](docs/atelier.jpg)](https://gokayfem.github.io/panorama-shader-editor/?world=ember)

| Action | Control |
|---|---|
| Turn | Drag |
| Fly | WASD or arrow keys, Q down, E up, Shift for a speed boost |
| Move forward or back | Scroll or pinch. Touch devices also get a flight pad. |
| Change viewpoint | V cycles through three views. 0 resets the camera. |
| Edit a structure | Click or tap it. Move X/Y/Z, adjust height or hide it in **Pick**. |
| Change a whole world | **Shape** for dimensions and seed. **Light** for sun direction, haze, bloom, exposure, animation speed and field of view. |
| Inspect | 1–7 change looks, Space pauses animation, H hides the controls, Esc returns. |
| Undo / redo | Toolbar arrows, ⌘/Ctrl Z or ⇧ ⌘/Ctrl Z |
| Apply shader edits | **Code → Apply all** or ⌘/Ctrl Enter |

Each world keeps its own edits and undo history while the tab is open. **Pick** lists modified parts, including hidden ones. A world supports up to 24 individually edited parts. Height scales from Y = 0. The camera flies freely, with no collision detection. Parts can intersect and terrain changes can leave structures above or below the ground.

## Export

- **3D viewer · HTML** embeds the selected world, renderer and flight controls in a single file. It opens offline in a WebGL 2 browser and contains no picture of the scene.
- **Save project · JSON** stores the active world's applied shader code, parameters, part edits, camera and animation state. Reopen it in **Export → Open project**. Draft code and undo history stay in the tab. Only open projects and run shaders you trust.
- **Current view · PNG** renders the viewport without controls or selection highlights.
- **360° panorama · PNG** renders six overlapping perspectives at the current camera position and time. The result is a 2048 × 1024 equirectangular image with a level horizon and your heading at the center. Screen-space effects can vary across face boundaries.

## How the worlds are built

The scene renderer loads **no image textures, depth maps, mesh files or splats**. The CPU submits an index grid and instance counts. A vertex shader computes each surface from the grid coordinates, instance ID, controls, seed and time. Moving around a structure reveals the geometry generated on its other side.

Five GLSL sections are live-editable. Changes compile together. A failed compilation keeps the last working scene.

| Section | Responsibility |
|---|---|
| Geometry | `model(g, i, uv, data)` returns a world-space position and writes three interpolated values. |
| Material | `shade(g, i, uv, data, p, n, v, shadow)` computes surface color, lighting and atmosphere. |
| Sky | `sky(d)` computes the background for a unit view ray. |
| Shared | Helpers shared by geometry, material and sky. |
| Finish | `finish(c, e, uv)` maps the lit frame and its local edge strength to a look. |

**Code → Draw groups & parameters** lists each grid size, instance count and slider index. Use `uP[0]` through `uP[7]`, `uSeed`, `uTime`, `uFog`, `uSun` and `uEye`. The Y axis points up. The same geometry runs in the shadow, planar reflection, picking and main passes. Some effects use approximations, including the desert orb's reflection and underwater light.

- [World and part definitions](proc/worlds.js) · [WebGL renderer](proc/renderer.js) · [GLSL pipeline](proc/shaders.js)
- [Finishes](proc/finish.js) · [Editor](proc/editor.js) · [Flight controls](proc/flight.js)
- [Standalone export](proc/export.js) · [Panorama export](proc/panorama.js)

### From panoramic studies to procedural scenes

[Sperid Labs Iris360 Pro on fal](https://fal.ai/models/speridlabs/iris360-pro) generated the four [reference illustrations](assets/recipes.json). The worlds are hand-coded interpretations of those studies. Shapes, materials and unseen sides were authored for each scene. There is no automatic image-to-geometry conversion or model call at runtime.

The style gallery uses small previews rendered from these scenes. The older [panorama painting editor](https://gokayfem.github.io/panorama-shader-editor/panorama.html) uses the image and depth assets separately. [Its documentation](PANORAMA.md) covers opening older projects. The editing controls take inspiration from [Castle Editor](https://github.com/gokayfem/castle-editor).

## Run and test

Serve the repository with `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000). No build step, API keys or runtime packages are needed.

With Node.js 24:

```sh
npm ci
npx playwright install --only-shell chromium
npm test
```

[Procedural tests](tests/procedural.test.js) block images, allow only local JavaScript modules, render all four worlds and check camera movement, geometry edits, style changes, picking and shader error recovery. [Legacy tests](tests/renderer.test.js) cover the separate panorama editor. Set `CHROME_PATH` to use a local Chrome executable.

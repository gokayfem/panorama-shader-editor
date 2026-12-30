# Panorama to Editable Procedural Worlds

[**Open the 3D editor →**](https://gokayfem.github.io/panorama-shader-editor/) · [**Explore the painted panoramas →**](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=undertow)

Fly through fourteen GLSL worlds in your browser. Edit the geometry, materials and lighting as you explore, then export a standalone HTML viewer. No install or API key is required.

[![Lagoon, a castle beyond flower-covered arches over a blue sea](docs/lagoon.jpg)](https://gokayfem.github.io/panorama-shader-editor/?world=lagoon)

## Six new examples

[**Lagoon**](https://gokayfem.github.io/panorama-shader-editor/?world=lagoon) opens first. Press **Approach** to fly toward the castle. Press **V** for an elevated view, open **Pick** and click a turret. **Move X** and **Height ×** move and scale the castle, its island and its waterfalls together. **Shape → Arcade height** changes the bridges independently.

The [Lagoon shader](proc/scenes/lagoon.js) combines the arches from Salt Basilica with the castle from Apricot Heights. Both panorama references are linked in **Worlds**. The five examples below each pair a painted panorama with a hand-coded 3D interpretation.

![Five GLSL worlds rendered from their entry cameras](docs/daylight-3d.jpg)

| Open in 3D | Guided flight | Geometry and materials |
|---|---|---|
| [Breakwater](https://gokayfem.github.io/panorama-shader-editor/?world=breakwater) | Surf between curling breakers | [Wave surfaces, foam, causeway](proc/scenes/breakwater.js) |
| [Salt Basilica](https://gokayfem.github.io/panorama-shader-editor/?world=undertow) | Cross the arcade and rise to the rose window | [Pier bundles, flowers, tracery and glass](proc/scenes/undertow.js) |
| [Sorbet Canyon](https://gokayfem.github.io/panorama-shader-editor/?world=sorbet) | Drift past the striped sandstone | [Arches, river, stairs, palms](proc/scenes/sorbet.js) |
| [Citrine Mile](https://gokayfem.github.io/panorama-shader-editor/?world=citrine) | Glide along the flower-lined road | [Vaults, waterfalls and meadows](proc/scenes/citrine.js) |
| [Apricot Heights](https://gokayfem.github.io/panorama-shader-editor/?world=vesper) | Ascend toward the flying bridges | [Viaducts, castle, cloud sea](proc/scenes/vesper.js) |

Use **7** for Clay and **1** for the illustrated finish. Under **Light**, choose **Fine** for smoother edges or **Performance** for faster flight.

In Breakwater the center and the two wave sections share boundary vertices and material coordinates. The curve rolls over the lip and slopes back to sea level. The lip curls after the swell rises, and spray increases as the lip pitches forward. These are animated parametric surfaces. Hiding a breaker flattens that section of the sea. Its lateral movement is limited near the center to keep the trough closed.

The [shared shader code](proc/scenes/pigment.js) defines cloud shading, water reflections, distance haze and the illustrated finish. The five scenes use the Daylight paintings below as visual studies. Each is hand-built from parametric surfaces. The renderer generates the geometry and color on the GPU. The menus show small renders of each look. The worlds also run with images blocked.

## Daylight · five painted panoramas

Seedream 5.5 generated the illustrations. [Sperid Labs’ Iris360 Pro on fal](https://fal.ai/models/speridlabs/iris360-pro) expanded them into 360° panoramas. Choose **Worlds → Painted worlds · 360°** in any of the five scenes to see its reference in the panorama editor. [Views, controls and generation details](PANORAMA.md#daylight)

## Interactive worlds

[![Jelly arches, a castle above the clouds, a quartz cavern and an illustrated paper sea](docs/new-worlds.jpg)](https://gokayfem.github.io/panorama-shader-editor/?world=cloud)

Each has a short camera sequence and a slider above the viewport. Press the play button next to the slider, then drag to take over. **Undo** restores the previous shape and camera. **V** cycles through three viewpoints.

| World | Try this | Shader |
|---|---|---|
| [Jelly Basin](https://gokayfem.github.io/panorama-shader-editor/?world=jelly) | Press **Ripple** to enter the arches. Tap a hill twice and watch the waves meet. Change **Firmness** to slow its recoil. | [jelly.js](proc/scenes/jelly.js) |
| [Cloud Kingdom](https://gokayfem.github.io/panorama-shader-editor/?world=cloud) | Press **Reveal** to lower the cloud bank. Fly under the viaducts to find stained glass and hanging gardens. | [cloud.js](proc/scenes/cloud.js) |
| [Living Geode](https://gokayfem.github.io/panorama-shader-editor/?world=geode) | Tap a rock or the water to plant quartz. Press **Bloom** or scrub **Growth** to close and reopen the passages. | [geode.js](proc/scenes/geode.js) |
| [Folded Sea](https://gokayfem.github.io/panorama-shader-editor/?world=paper) | Press **Unfold** to turn an engraved chart into a pop-up coastline. Fly through the seven layers of the sea arch. | [paper.js](proc/scenes/paper.js) |

In Jelly Basin and Living Geode, tap with the controls hidden, with no panel open, or while using **Shape**. Open **Pick** to move individual parts instead. The last eight pulses can overlap. Plant up to eight clusters, undo a planting, or use **Shape → Clear planted quartz**. Tapping and guided sequences resume playback.

[How the new worlds render and perform at 1080p](docs/rendering.md#interactive-worlds)

## The original four

[![The brass rings change size and tilt as the camera circles the orrery](docs/shape.gif)](https://gokayfem.github.io/panorama-shader-editor/?world=tide)

**Try the Orrery.** Open **Shape** and change **Sphere radius**. Press **V** to see it from the side. Select **Clay** to inspect the geometry, then click the rings and move the armillary across the lagoon. The shadows and reflection follow.

[Compare the lighting and materials before and after](docs/comparison.jpg) · [Renderer changes and 1080p benchmark](docs/rendering.md)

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
| Edit a structure | Open **Pick**, then tap a structure to move X/Y/Z, adjust height or hide it. |
| Change a whole world | **Shape** for dimensions and seed. **Light** for sun direction, haze, bloom, exposure, animation speed and field of view. |
| Inspect | 1–7 change looks, Space pauses animation, H hides the controls, Esc returns. |
| Undo / redo | Toolbar arrows, ⌘/Ctrl Z or ⇧ ⌘/Ctrl Z |
| Apply shader edits | **Code → Apply all** or ⌘/Ctrl Enter |

Copy the address bar to share the selected world and look. Save a project to share your edits. Each world keeps its own edits and undo history while the tab is open. **Pick** lists modified parts, including hidden ones. A world supports up to 24 individually edited parts. Height scales from Y = 0. The camera flies freely, with no collision detection. Parts can intersect and terrain changes can leave structures above or below the ground.

## Export

- **3D viewer · HTML** embeds the selected world, renderer and flight controls in a single file. Ten worlds keep their guided sequence, main slider and tap gestures where available. It opens offline in a WebGL 2 browser and contains no picture of the scene.
- **Save project · JSON** stores the active world's applied shader code, parameters, part edits, surface hits, camera and animation state. Reopen it in **Export → Open project**. Draft code and undo history stay in the tab. Only open projects and run shaders you trust.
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

**Code → Draw groups & parameters** lists each grid size, instance count and slider index. Use `uP[0]` through `uP[7]`, `uSeed`, `uTime`, `uFog`, `uSun` and `uEye`. Each of the eight `uTouches` entries holds a surface position in `.xyz` and the scene time of the tap in `.w`. A negative time means the slot is empty. The Y axis points up. The same geometry runs in the shadow, planar reflection, picking and main passes. Some effects use approximations, including the desert orb's reflection and underwater light.

- [World and part definitions](proc/worlds.js) · [WebGL renderer](proc/renderer.js) · [GLSL pipeline](proc/shaders.js)
- [Finishes](proc/finish.js) · [Editor](proc/editor.js) · [Flight controls](proc/flight.js)
- [Standalone export](proc/export.js) · [Panorama export](proc/panorama.js)

### From panoramic studies to procedural scenes

[Sperid Labs Iris360 Pro on fal](https://fal.ai/models/speridlabs/iris360-pro) generated the four [reference illustrations](assets/recipes.json). The original four worlds are hand-coded interpretations of those studies. Jelly Basin, Cloud Kingdom, Living Geode and Folded Sea were built directly in GLSL. Shapes, materials and unseen sides were authored for each scene. There is no automatic image-to-geometry conversion or model call at runtime.

The style gallery uses small previews rendered from these scenes. The older [panorama painting editor](https://gokayfem.github.io/panorama-shader-editor/panorama.html) uses the image and depth assets separately. [Its documentation](PANORAMA.md) covers opening older projects. The editing controls take inspiration from [Castle Editor](https://github.com/gokayfem/castle-editor).

## Run and test

Serve the repository with `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000). No build step, API keys or runtime packages are needed.

With Node.js 24:

```sh
npm ci
npx playwright install --only-shell chromium
npm test
```

[Procedural tests](tests/procedural.test.js) block images, allow only local JavaScript modules, render all fourteen worlds and check camera movement, geometry edits, style changes, picking and shader error recovery. The [offline viewer test](tests/viewer.test.js) opens an exported world, plants a crystal, runs the guided sequence and resets the view. [Legacy tests](tests/renderer.test.js) cover the separate panorama editor. Set `CHROME_PATH` to use a local Chrome executable.

## Citation

If you use this repository in your work, please cite it using the BibTeX below or the [citation metadata](CITATION.cff). Please also cite any third-party work you use.

Repository maintained by [Gökay Aydoğan](https://www.researchgate.net/profile/Goekay-Aydogan-2) at [fal.ai](https://fal.ai) ([ORCID](https://orcid.org/0000-0002-2343-9433) · [gokay@fal.ai](mailto:gokay@fal.ai)).

<details>
<summary>📚 <i>BibTeX</i></summary>

```bibtex
@misc{aydogan2026panoramashadereditor,
  author       = {Gökay Aydoğan},
  title        = {{Panorama to Editable Procedural Worlds}},
  year         = {2026},
  howpublished = {\url{https://github.com/gokayfem/panorama-shader-editor}},
  note         = {GitHub repository, fal.ai},
  url          = {https://github.com/gokayfem/panorama-shader-editor}
}
```

</details>

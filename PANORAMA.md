# Atelier 360° · Panorama shader editor

[**Open the editor →**](https://gokayfem.github.io/panorama-shader-editor/panorama.html)

Paint a shader onto a 360° world. Turn the camera, change the shader, and the paint stays where you put it. Export the result as a panorama or a single HTML file anyone can explore offline.

[![Painting Blueprint over the observatory, rotating the camera, then switching the painted area to Gold leaf](docs/paint.gif)](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=tide&style=cyan)

**Try the brush.** Select **Blueprint → Brush → Style**. Paint across the brass rings, then click **Gold leaf**. Right-drag or select **Look** to turn around. Switch **Style area** back to **Entire world** to keep the mask for later. **Source** compares the unedited panorama from the same angle.

## Daylight

Five unpopulated painted landscapes. Open a panorama below, or use the reference links in the 3D editor’s **Worlds** panel.

![Views of the five panoramas rendered by the editor](docs/daylight.jpg)

| World | Open panorama | GLSL uWorld |
|---|---|---|
| Citrine Mile | [View in 360°](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=citrine) | 5 |
| Apricot Heights | [View in 360°](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=vesper) | 6 |
| Salt Basilica | [View in 360°](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=undertow) | 7 |
| Breakwater | [View in 360°](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=breakwater) | 8 |
| Sorbet Canyon | [View in 360°](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=sorbet) | 9 |

Native starts with particles and relief lighting off to preserve the painted colors. Try Living for moving sunlight or reflections. Shift-drag to lean within the estimated depth field. Each painting has one central viewpoint.

[Seedream 5.5 Edit](https://fal.ai/models/bytedance/seedream/v5.5/edit) generated new 3840 × 2160 paintings using selected public frames by [Personality](https://x.com/hi_personality) as visual references. Each painting became the image input for Iris360 Pro. The [recipes](assets/recipes.json) record both stages including the reference links. The source frames are external and their availability may change.

## Original four worlds

| Jump into a world | Try this |
|---|---|
| [The Orrery · Gold leaf](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=tide&style=gold) | Adjust foil coverage in **Tune** until only the brass and reflections catch the light. |
| [Lantern Quay · Living](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=ember&style=living) | Follow the red bridge and watch the lights pulse. |
| [Porcelain Sea · Tapestry](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=reef&style=weave) | Zoom into a shell and adjust the stitch size. Switch to **Living** for moving caustics. |
| [Ochre Vale · Blueprint](https://gokayfem.github.io/panorama-shader-editor/panorama.html?world=dune&style=cyan) | Paint architectural linework over the dunes. |

![Each row shows the same viewpoint in one world with three different shaders](docs/gallery.jpg)

Native, Risograph, Gold leaf, Cel ink, Blueprint, Tapestry, Soft pastel and Living are editable GLSL programs. The first **Tune** slider changes the active shader's material setting. Other controls adjust exposure, style blend, particles, haze, light direction and surface relief.

## Controls

[![The Orrery in the editor](docs/editor.jpg)](https://gokayfem.github.io/panorama-shader-editor/panorama.html)

| Action | Control |
|---|---|
| Look around or zoom | Drag or arrow keys. Scroll, pinch, or use + and −. |
| Lean within the depth field | Shift-drag or use the two Lean sliders in Tune. |
| Change look | Thumbnail or keys 1–8. On small screens, swipe the strip. |
| Paint | Brush → Style, Glow, Mist or Erase. Right-drag turns the camera. |
| Inspect | B toggles Source, 0 resets the view, Space rotates, H hides controls, Esc returns. |
| Undo or redo | Toolbar arrows, ⌘/Ctrl Z or ⇧ ⌘/Ctrl Z. Switching worlds resets history. |
| Apply GLSL | Code → Apply or ⌘/Ctrl Enter. A compile error keeps the last working program. |

## Bring your own world

In **Worlds**, open a 2:1 equirectangular JPEG, PNG or WebP up to 8192 pixels wide and 40 MiB, subject to your GPU's texture limit. Optionally load an aligned 2:1 grayscale depth map with white nearby and black far away. Local files stay in your browser. You can paint, style and export without depth.

Edits stay in memory while the tab is open. **Export** offers:

- **Interactive HTML** embeds the selected shader, imagery, paint and settings in an offline viewer. Animation restarts on opening.
- **360° panorama · PNG** renders the whole sphere from the center at up to 4096 × 2048. **Current view · PNG** captures the viewport without the interface. Both respect Source mode.
- **Fragment shader · GLSL** downloads the assembled shader. It needs the renderer's textures and uniforms.
- **Save project · JSON** saves this world, applied code for every style, camera, settings and brush mask. Custom imagery is embedded. Bundled worlds are referenced by ID. Reopen in **Export → Open project**. Draft code and undo history are excluded. Only run shader code or open projects you trust.

## How it works

The panorama supplies the scene's color and detail. WebGL 2 projects each view ray onto the sphere and uses estimated inverse depth for a small camera offset, relief lighting and distance haze. The brush uses the same ray calculation and stores glow, mist and style coverage in the RGB channels of a 1024 × 512 spherical mask. A stroke can cross the longitude seam.

This is a single-view reconstruction. The buildings and terrain are part of the texture. Depth is relative, reflections can confuse it, and large offsets can stretch silhouettes. There is no geometry behind occluders or free walking.

### Edit a shader

Paste this into **Code** to reveal the depth estimate through the style brush. The first Tune slider controls the transition.

```glsl
vec3 style(vec3 color, vec3 dir, float nearDepth) {
    vec3 ink = vec3(0.04, 0.08, 0.25);
    vec3 light = vec3(1.0, 0.82, 0.44);
    return mix(ink, light, smoothstep(uDetail - 0.2, uDetail + 0.2, nearDepth));
}
```

Color is sRGB. Direction is a unit vector with +Y up and +Z at the panorama center. Use `sampleColor(dir)`, `sampleDepth(dir)`, `uDetail` (0–1), `uTime` (seconds) and `uWorld` (0–3 and 5–9 for built-ins, 4 for local images). For effects that stay fixed as you look around, use direction instead of screen coordinates.

- [Presets and particles](src/styles.js) · [Living shader](src/living.js)
- [Projection, lighting and brush GLSL](src/base.js) · [WebGL renderer](src/engine.js)
- [World settings](src/worlds.js) · [Editor](src/main.js) · [Standalone viewer](src/export.js)

### Artwork and depth

The nine 4096 × 2048 panoramas were generated with [Sperid Labs Iris360 Pro on fal](https://fal.ai/models/speridlabs/iris360-pro). [Recipes](assets/recipes.json) include the prompts, seeds, model inputs and original JPEG links. The editor serves local WebP copies. [Depth Anything V2 Small](tools/depth.md) produced the relative depth maps offline. Generation is separate from the editor. No API key or paid model call is needed to use it.

The style gallery and direct editing controls take inspiration from [Castle Editor](https://github.com/gokayfem/castle-editor).

## Run locally

Serve the project root with `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000) in a WebGL 2 browser. No build step or runtime package dependencies.

To run the renderer tests with Node.js 24:

```sh
npm ci
npx playwright install --only-shell chromium
npm test
```

Alternatively, set `CHROME_PATH` to a Chrome executable. GitHub Actions runs the tests on pushes and pull requests. GitHub Pages serves the main branch directly.

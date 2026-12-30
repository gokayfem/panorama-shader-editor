import { before, after, test } from 'node:test'
import { worlds, defaults } from '../src/worlds.js'
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'

let browser, page
before(async () => {
    browser = await chromium.launch({
        executablePath: process.env.CHROME_PATH,
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    })
    page = await browser.newPage()
    // Serve just the renderer and its textures, independent of the app UI.
    await page.route('**/*', route => {
        const { pathname } = new URL(route.request().url())
        if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
        if (!/^\/(src|assets)\/[\w-]+\.(js|png|webp)$/.test(pathname)) return route.abort()
        const path = fileURLToPath(new URL('..' + pathname, import.meta.url))
        return route.fulfill({ path }).catch(() => route.abort())
    })
    await page.goto('http://localhost/')
    await page.evaluate(async () => {
        const { createEngine } = await import('/src/engine.js')
        const { styles } = await import('/src/styles.js')
        const canvas = document.createElement('canvas')
        canvas.width = 129
        canvas.height = 81
        const engine = createEngine(canvas)
        const gl = canvas.getContext('webgl2')
        function check(ok, reason) {
            if (!ok) throw Error(reason)
        }
        function frame(state = {}, time = 7) {
            engine.draw(state, time)
            const pixels = new Uint8Array(canvas.width * canvas.height * 4)
            gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
            const error = gl.getError()
            check(error === gl.NO_ERROR, 'WebGL error ' + error)
            return pixels
        }
        function difference(a, b) {
            let sum = 0
            for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i])
            return sum / a.length
        }
        function patterned(pixels) {
            const colors = new Set(new Uint32Array(pixels.buffer))
            return colors.size >= 8
        }
        async function load(src) {
            const image = new Image()
            image.src = src
            await image.decode()
            return image
        }
        function fixture(rgb) {
            const c = document.createElement('canvas')
            c.width = 512
            c.height = 256
            const ctx = c.getContext('2d')
            const data = ctx.createImageData(c.width, c.height)
            for (let i = 0; i < data.data.length / 4; i++) {
                data.data.set([...rgb(i % c.width, Math.floor(i / c.width)), 255], i * 4)
            }
            ctx.putImageData(data, 0, 0)
            return load(c.toDataURL())
        }
        const photo = await fixture((x, y) => [x / 2, y, (x % 32) * 8])
        const depth = await fixture((x, y) => [y, y, y])
        function reset(image = photo, map = depth) {
            engine.setMask(null)
            engine.setWorld(image, map)
            engine.setCode(styles[0].code)
        }
        Object.assign(window, { engine, styles, frame, check, difference, patterned, reset, load })
    })
})
after(async () => { await browser?.close() })

test('native projection preserves color and orientation, depth enables parallax', () => page.evaluate(() => {
    reset()
    const state = { yaw: 90, pitch: 45 }
    const pixels = frame(state)
    const center = (pixels.length - 4) / 2
    check(Math.abs(pixels[center] - 192) <= 2 && Math.abs(pixels[center + 1] - 64) <= 2,
        'Expected u = 0.75, v = 0.25 at the center')
    const shift = { offsetX: 1, depth: 1 }
    check(difference(frame(), frame(shift)) > 1, 'Missing parallax')
    reset(undefined, null)
    check(difference(frame(), frame(shift)) === 0, 'Upload without depth shifted')
}))

test('presets produce distinct images and bad GLSL preserves the active program', () => page.evaluate(() => {
    reset()
    const render = () => frame({ world: 2 })
    const frames = [render()]
    check(styles.length >= 8, 'Missing styles')
    for (const { id, code } of styles.slice(1)) {
        engine.setCode(code)
        const output = render()
        check(patterned(output) && frames.every(previous => difference(output, previous) > 2), id)
        frames.push(output)
    }
    const source = engine.getSource()
    let rejected = false
    try { engine.setCode('vec3 style(') } catch { rejected = true }
    check(rejected && engine.getSource() === source, 'Invalid source replaced active source')
    check(difference(render(), frames.at(-1)) === 0, 'Compile failure changed output')
    engine.setCode(styles[0].code)
    check(difference(render(), frames[0]) === 0, 'Could not return to Native')
}))

test('brush wraps at the seam, survives restore and respects Original', () => page.evaluate(() => {
    reset()
    const state = { yaw: 180 }
    const native = frame(state)
    engine.paint(state, 0.5, 0.5, 'glow', 12, 1)
    const mask = engine.getMask()
    const red = x => mask[4 * (256 * 1024 + x)]
    check(red(0) > 200 && red(1023) > 200 && red(512) === 0, 'Stamp did not wrap')
    const painted = frame(state)
    check(difference(native, painted) > 0.2, 'Stamp invisible')
    engine.setMask(null)
    check(difference(frame(state), native) === 0, 'Clear failed')
    engine.setMask(mask)
    check(difference(frame(state), painted) === 0, 'Restore failed')
    engine.setCode(styles[1].code)
    const original = frame({ ...state, original: true, depth: 1, offsetX: 1, fog: 1, exposure: 1 })
    check(difference(original, native) < 0.1, 'Original did not bypass edits')
}))

for (const [index, { id }] of worlds.entries()) {
    test('bundled panorama and depth — ' + id, () => page.evaluate(async ({ state, id }) => {
        const image = await load('/assets/' + id + '.webp')
        const map = await load('/assets/' + id + '-depth.png')
        check(image.width === 4096 && image.height === 2048, 'Unexpected panorama resolution')
        check(map.width === map.height * 2, 'Depth aspect ratio mismatch')
        reset(image, map)
        check(patterned(frame(state)), 'Empty panorama')
        if (state.shaderId >= 5) {
            engine.setCode(styles.find(s => s.id === 'living').code)
            check(difference(frame(state, 0), frame(state, 3)) > 0.01, 'Static Living shader')
        }
        engine.setCode('vec3 style(vec3 color, vec3 dir, float z) { return vec3(z); }')
        check(patterned(frame(state)), 'Flat depth')
    }, { state: defaults(index), id }))
}

test('paint and erase track the cursor with parallax', () => page.evaluate(() => {
    reset()
    const state = { yaw: -50, pitch: -40, depth: 1, offsetX: 1, offsetY: 1 }
    const x = 37, y = 26
    // The pointer origin is top left. readPixels counts rows from the bottom.
    const i = ((80 - y) * 129 + x) * 4
    const stamp = (mode, radius) => engine.paint(state, (x + 0.5) / 129, (y + 0.5) / 81, mode, radius, 1)
    const before = frame(state)[i]
    stamp('glow', 1)
    check(frame(state)[i] > before + 55, 'Stamp missed cursor')
    stamp('erase', 5)
    check(Math.abs(frame(state)[i] - before) < 5, 'Eraser missed cursor')
}))

test('local style scales mix only within painted regions and can be erased', () => page.evaluate(() => {
    reset()
    const state = { local: true, mix: 0.5 }
    const native = frame(state)
    engine.setCode('vec3 style(vec3 c, vec3 d, float z) { return vec3(0.0); }')
    check(difference(native, frame(state)) === 0, 'Empty style mask changed the image')
    engine.paint(state, 0.5, 0.5, 'style', 10, 1)
    const local = frame(state)
    const center = (native.length - 4) / 2
    check(Math.abs(local[center] - native[center] / 2) < 2, 'Wrong local blend')
    check(local[0] === native[0], 'Style leaked outside stamp')
    check(frame({ ...state, local: false })[0] < native[0], 'Global style constrained by stamp')
    engine.paint(state, 0.5, 0.5, 'erase', 10, 1)
    check(Math.abs(frame(state)[center] - native[center]) < 2, 'Style remained after erasing')
}))

test('Living animates inside the painted area', () => page.evaluate(() => {
    reset()
    const state = { local: true, world: 2 }
    const native = frame(state)
    engine.setCode(styles.find(s => s.id === 'living').code)
    check(difference(native, frame(state)) === 0, 'Style visible with empty mask')
    engine.paint(state, 0.5, 0.5, 'style', 18, 1)
    const painted = frame(state)
    check(difference(native, painted) > 0.1, 'Style not revealed')
    check(difference(painted, frame(state, 12)) > 0.01, "No animation within stamp")
    check(difference(native.slice(0, 516), painted.slice(0, 516)) === 0, 'Style leaked outside stamp')
}))

test('sphere projection preserves panorama orientation independently of camera pose', () => page.evaluate(() => {
    reset()
    const state = { sphere: true, yaw: 113, pitch: -56, offsetX: 1, offsetY: 1, depth: 1 }
    const pixels = frame(state)
    check(difference(frame({ sphere: true }), pixels) === 0, 'Camera pose changed sphere export')
    for (const [x, y] of [[32, 60], [64, 40], [96, 20]]) {
        const i = 4 * (y * 129 + x)
        check(Math.abs(pixels[i] - 256 * (x + 0.5) / 129) < 2, 'Incorrect longitude')
        check(Math.abs(pixels[i + 1] - 256 * (1 - (y + 0.5) / 81)) < 2, 'Incorrect latitude')
    }
    engine.setCode('vec3 style(vec3 c, vec3 d, float z) { return d * 0.5 + 0.5; }')
    const directions = frame(state)
    check(directions[4 * (40 * 129 + 64) + 2] > 253, 'Center must face +Z')
    check(directions[4 * (40 * 129 + 96)] > 253, 'Right must face +X')
    check(directions[4 * (80 * 129 + 64) + 1] > 253, 'Top must face +Y')
}))

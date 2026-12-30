import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

let browser, page
const blocked = []
before(async () => {
    browser = await chromium.launch({
        executablePath: process.env.CHROME_PATH,
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    })
    page = await browser.newPage()
    // Only procedural modules can load. CSP blocks inline images too.
    await page.route('**/*', route => {
        const { pathname } = new URL(route.request().url())
        if (pathname === '/') return route.fulfill({
            contentType: 'text/html',
            headers: { 'Content-Security-Policy': "default-src 'none'; script-src 'self'" },
            body: '<!doctype html><canvas width="192" height="108"></canvas>',
        })
        if (!/^\/proc\/(scenes\/)?[\w-]+\.js$/.test(pathname)) {
            blocked.push(pathname)
            return route.abort()
        }
        return route.fulfill({ path: fileURLToPath(new URL('..' + pathname, import.meta.url)) })
    })
    await page.goto('http://localhost/')
    await page.evaluate(async () => {
        const { createRenderer } = await import('/proc/renderer.js')
        window.renderer = createRenderer(document.querySelector('canvas'))
    })
})
after(async () => {
    await browser?.close()
    assert.deepEqual(blocked, [])
})

for (const id of ['ember', 'reef', 'dune', 'tide', 'jelly', 'cloud', 'geode', 'paper', 'breakwater', 'citrine', 'sorbet', 'vesper', 'undertow', 'lagoon']) {
    test(id + ' renders and responds to movement, geometry and style without images', async () => {
        const result = await page.evaluate(async id => {
            const { worlds, defaults: makeState } = await import('/proc/worlds.js')
            const scene = worlds.find(w => w.id === id)
            const canvas = document.querySelector('canvas')
            const gl = canvas.getContext('webgl2')
            const defaults = makeState(scene)
            const params = defaults.params
            function frame(changes) {
                renderer.draw({ ...defaults, ...changes }, 3)
                const pixels = new Uint8Array(canvas.width * canvas.height * 4)
                gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
                const error = gl.getError()
                if (error !== gl.NO_ERROR) throw Error('WebGL error ' + error)
                return pixels
            }
            renderer.load(scene)
            // Compare the same GPU geometry path before and after compilation.
            frame()
            const native = frame()
            function difference(changes) {
                const edited = frame(changes)
                let sum = 0
                for (let i = 0; i < native.length; i++) sum += Math.abs(native[i] - edited[i])
                return sum / native.length
            }
            const camera = scene.camera.slice()
            camera[0] += 3
            const move = difference({ camera })
            const geometry = difference({ params: [scene.params[0][1], ...params.slice(1)] })
            const style = difference({ style: 2 })
            let rejected = false
            try {
                renderer.load({ ...scene, fragment: 'vec3 shade(' })
            } catch {
                rejected = true
            }
            const afterFailure = difference()
            renderer.load(scene)
            return {
                colors: new Set(new Uint32Array(native.buffer)).size,
                move, geometry, style, rejected, afterFailure, recovered: difference(),
            }
        }, id)
        assert.ok(result.colors > 256, 'Expected a detailed image')
        assert.ok(result.move > 2, 'Translation with fixed orientation had little effect')
        assert.ok(result.geometry > 0.5, 'First geometry parameter had little effect')
        assert.ok(result.style > 3, 'Blueprint had little effect')
        assert.ok(result.rejected, 'Invalid shader accepted')
        assert.equal(result.afterFailure, 0, 'Compile failure changed output')
        assert.equal(result.recovered, 0, 'Reload failed to restore output')
    })
}

test('GPU picking follows the Orrery armillary through edits and a vertex compile failure', async () => {
    const result = await page.evaluate(async () => {
        const { worlds, defaults } = await import('/proc/worlds.js')
        const scene = worlds.find(w => w.id === 'tide')
        const state = defaults(scene)
        const gl = document.querySelector('canvas').getContext('webgl2')
        renderer.load(scene)
        const checkGL = () => {
            const error = gl.getError()
            if (error !== gl.NO_ERROR) throw Error('WebGL error ' + error)
        }
        function pick(x = 0.44) {
            const id = renderer.pick(state, 3, x, 0.5)
            checkGL()
            return id
        }
        function centerPatch() {
            renderer.draw(state, 3)
            const pixels = new Uint8Array(24 * 24 * 4)
            gl.readPixels(84, 42, 24, 24, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
            checkGL()
            return pixels.join(',')
        }
        const original = centerPatch()
        const id = pick()
        state.edits[id] = [12, 0, 0, 1]
        const moved = centerPatch() !== original
        const atCenter = pick()
        const atRight = pick(0.74)
        let rejected = false
        try { renderer.load({ ...scene, vertex: 'vec3 model(' }) }
        catch { rejected = true }
        const afterError = pick(0.74)
        state.edits[id] = [12, 0, 0, 0]
        const hidden = pick(0.74)
        delete state.edits[id]
        const restored = centerPatch() === original && pick() === id
        return { id, moved, atCenter, atRight, rejected, afterError, hidden, restored }
    })
    assert.equal(result.id, 1000, 'Expected armillary at center')
    assert.ok(result.moved, 'Moving part did not change rendered image')
    assert.notEqual(result.atCenter, result.id)
    assert.equal(result.atRight, result.id)
    assert.ok(result.rejected)
    assert.equal(result.afterError, result.id)
    assert.notEqual(result.hidden, result.id)
    assert.ok(result.restored)
})

test('cached reef geometry matches direct rendering through layout, shape and part edits', async () => {
    const results = await page.evaluate(async () => {
        const { worlds, defaults } = await import('/proc/worlds.js')
        const scene = worlds.find(w => w.id === 'reef')
        const canvas = document.querySelector('canvas')
        const gl = canvas.getContext('webgl2')
        const initial = defaults(scene)
        const layout = { ...initial, seed: 37 }
        const shape = { ...layout, params: [scene.params[0][1], ...layout.params.slice(1)] }
        const move = { ...shape, edits: { 1000: [4, 1, 0, 1] } }
        const states = { initial, layout, shape, move }
        function frame(state) {
            renderer.draw(state, 3)
            const pixels = new Uint8Array(canvas.width * canvas.height * 4)
            gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
            const error = gl.getError()
            if (error !== gl.NO_ERROR) throw Error('WebGL error ' + error)
            return pixels
        }
        function delta(a, b) {
            let sum = 0
            for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i])
            return sum / a.length
        }
        renderer.load({ ...scene, staticGroups: [] })
        const reference = Object.values(states).map(frame)
        renderer.load(scene)
        let captures = 0
        const begin = gl.beginTransformFeedback
        gl.beginTransformFeedback = mode => {
            captures++
            begin.call(gl, mode)
        }
        try {
            return Object.entries(states).map(([name, state], i) => {
                captures = 0
                // Two stable draws enable caching. Test both the transition and the baked frame.
                const first = delta(reference[i], frame(state))
                const stable = delta(reference[i], frame(state))
                const change = i ? delta(reference[i], reference[i - 1]) : null
                return { name, first, stable, change, captures }
            })
        } finally {
            gl.beginTransformFeedback = begin
        }
    })
    for (const { name, first, stable, change, captures } of results) {
        assert.ok(change === null || change > 0.05, name + ' edit had little visual effect')
        assert.ok(first < 0.05 && stable < 0.05, name + ' mean byte differences: ' + [first, stable])
        if (name === 'move') assert.equal(captures, 0, 'Part move should reuse geometry')
        else assert.ok(captures > 0, name + ' did not capture geometry')
    }
})

test('depth picking plants quartz on the water and propagates a jelly pulse', async () => {
    const results = await page.evaluate(async () => {
        const { worlds, defaults } = await import('/proc/worlds.js')
        const { touchWorld } = await import('/proc/moments.js')
        const canvas = document.querySelector('canvas')
        const gl = canvas.getContext('webgl2')
        return ['jelly', 'geode'].map(id => {
            const scene = worlds.find(w => w.id === id)
            const s = defaults(scene)
            renderer.load(scene)
            function frame() {
                renderer.draw(s, 5)
                const pixels = new Uint8Array(canvas.width * canvas.height * 4)
                gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
                return pixels
            }
            const a = frame()
            const hit = renderer.hit(s, 5, 0.5, 0.95)
            const stamp = id === 'jelly' ? 4.35 : 2
            if (touchWorld(scene, s, stamp, hit)) throw Error('No surface hit in ' + id)
            const b = frame()
            const diff = a.reduce((sum, x, i) => sum + Math.abs(x-b[i]), 0) / a.length
            const part = renderer.pick(s, 5, .5, .54)
            let limit
            for (let i=0; i<8; i++) limit = touchWorld(scene, s, 5, hit)
            return { id, y: hit.point[1], diff, part, count: s.touches.length, limit, error: gl.getError() }
        })
    })
    for (const r of results) {
        assert.equal(r.error, 0)
        assert.ok(Math.abs(r.y) < 0.01, r.id + ' should hit the water surface, got y=' + r.y)
        assert.ok(r.diff > 0.5, r.id + ' contact should change the scene')
        assert.equal(r.count, 8)
        if (r.id === 'geode') {
            assert.equal(r.part, 5000)
            assert.ok(r.limit)
        } else assert.equal(r.limit, '')
    }
})

test('guided camera paths and parameter sweeps stay within editable bounds', async () => {
    const {worlds,defaults} = await import('../proc/worlds.js')
    const {moments,startMoment,momentFrame} = await import('../proc/moments.js')
    for(const scene of worlds.filter(w=>moments[w.id])) {
        const s=defaults(scene)
        startMoment(scene,s,1)
        for(let frame=0;frame<=330;frame++){
            momentFrame(scene,s,frame/60)
            assert.ok(s.camera.every(Number.isFinite))
            assert.ok(s.camera[1]>=.15 && s.camera[1]<=90)
            assert.ok(Math.abs(s.camera[4])<=89)
            assert.ok(s.params.every((v,j)=>v>=scene.params[j][1] && v<=scene.params[j][2]))
        }
    }
})

test('Breakwater shares positions and material coordinates along every trough row', async () => {
    // Read the GLSL model itself. A color screenshot can miss a subpixel crack.
    const delta = await page.evaluate(async () => {
        const { default: wave } = await import('/proc/scenes/breakwater.js')
        const { head } = await import('/proc/shaders.js')
        const rows = wave.groups[0][2]
        if (wave.groups[1][2] !== rows) throw Error('Sea strip tessellations differ')
        const gl = document.createElement('canvas').getContext('webgl2')
        const prog = gl.createProgram()
        function attach(type, code) {
            const shader = gl.createShader(type)
            gl.shaderSource(shader, code)
            gl.compileShader(shader)
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
            gl.attachShader(prog, shader)
        }
        attach(gl.VERTEX_SHADER, head + wave.common + wave.vertex + `
            uniform vec4 edit;
            out float error;
            void main(){
                float t=float(gl_VertexID/2)/float(${rows});
                int k=gl_VertexID%2;
                vec3 a,b;
                vec3 left=model(0,0,vec2(float(k),t),a);
                engTransform=edit;
                vec3 right=model(1,k,vec2(0,t),b);
                right.y*=engTransform.w;
                right+=engTransform.xyz;
                error=length(right-left)+length(b-a);
                gl_Position=vec4(0,0,0,1);
            }`)
        attach(gl.FRAGMENT_SHADER, '#version 300 es\nvoid main(){}')
        gl.transformFeedbackVaryings(prog, ['error'], gl.INTERLEAVED_ATTRIBS)
        gl.linkProgram(prog)
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog))
        gl.useProgram(prog)
        const result = new Float32Array((rows+1)*2)
        const target = gl.TRANSFORM_FEEDBACK_BUFFER
        gl.bindBufferBase(target, 0, gl.createBuffer())
        gl.bufferData(target, result.byteLength, gl.STREAM_READ)
        gl.enable(gl.RASTERIZER_DISCARD)
        let worst = 0
        for (const [time,swell,curl,edit] of [
            [0,1,1,[0,0,0,1]], [4,.55,.58,[-4,2,9,.6]],
            [11,1.5,1.19,[3,1,-8,1.4]], [6,1,1,[0,0,0,0]]
        ]) {
            gl.uniform1f(gl.getUniformLocation(prog,'uTime'),time)
            gl.uniform1fv(gl.getUniformLocation(prog,'uP'),[swell,curl,1,1])
            gl.uniform4fv(gl.getUniformLocation(prog,'edit'),edit)
            gl.beginTransformFeedback(gl.POINTS)
            gl.drawArrays(gl.POINTS,0,result.length)
            gl.endTransformFeedback()
            gl.getBufferSubData(target,0,result)
            if(gl.getError()!==gl.NO_ERROR)throw Error('Wave geometry readback failed')
            worst=Math.max(worst,...result)
        }
        gl.getExtension('WEBGL_lose_context')?.loseContext()
        return worst
    })
    assert.ok(delta < .00001, 'Trough boundary mismatch: '+delta)
})

test('Lagoon castle follows part edits and can be hidden independently', async () => {
    const ids = await page.evaluate(async () => {
        const { worlds, defaults } = await import('/proc/worlds.js')
        const scene = worlds.find(w => w.id === 'lagoon')
        renderer.load(scene)
        const s = defaults(scene)
        s.camera = scene.views[0]
        const center = () => renderer.pick(s, 1, .5, .38)
        const original = center()
        s.edits[3000] = [-28, 0, 0, 1]
        const moved = center(), left = renderer.pick(s, 1, .32, .38)
        s.edits[3000] = [0, 0, 0, 0]
        const hidden = center()
        delete s.edits[3000]
        return { original, moved, left, hidden, restored: center() }
    })
    assert.equal(ids.original, 3000)
    assert.notEqual(ids.moved, 3000)
    assert.equal(ids.left, 3000)
    assert.notEqual(ids.hidden, 3000)
    assert.equal(ids.restored, 3000)
})

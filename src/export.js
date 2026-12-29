import { fragment, paintFragment, paintVertex, vertex } from './base.js'

async function read(url) {
    const response = await fetch(url)
    if (!response.ok) throw new Error('Could not load a file needed for export.')
    return response
}

function dataURL(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
    })
}

async function embed(image) {
    if (!image) return null
    const src = image.currentSrc || image.src
    if (src.startsWith('data:')) return src
    return dataURL(await (await read(src)).blob())
}

// This function runs in the exported page. Keep all dependencies local.
async function play({state, name, image, depth, mask}) {
    const byId = id => document.getElementById(id)
    const canvas = byId('view'), tour = byId('tour'), toggle = byId('toggle')
    document.title = name + ' · Atelier 360°'
    byId('name').textContent = name
    const engine = createEngine(canvas)
    async function decode(url) {
        if (!url) return null
        const img = new Image()
        img.src = url
        await img.decode()
        return img
    }
    engine.setWorld(...await Promise.all([decode(image), decode(depth)]))
    engine.setCode('') // fragment() returns the exported, assembled shader.
    if (mask) {
        const raw = atob(mask.split(',')[1])
        const bytes = new Uint8Array(raw.length)
        for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
        engine.setMask(bytes)
    }
    byId('shader').href = URL.createObjectURL(new Blob([engine.getSource()], {type:'text/plain'}))
    byId('status').hidden = true
    byId('hud').hidden = false
    const home = {...state}
    let touring = false
    function setTour(on) {
        touring = on
        tour.setAttribute('aria-pressed', on)
        tour.textContent = on ? 'Stop' : 'Tour'
    }
    tour.onclick = () => setTour(!touring)
    byId('home').onclick = () => {
        setTour(false)
        Object.assign(state, home)
    }
    toggle.onclick = () => {
        const hidden = document.body.classList.toggle('quiet')
        toggle.textContent = hidden ? 'Show' : 'Hide'
        toggle.setAttribute('aria-expanded', !hidden)
    }
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
    function zoom(factor) {
        state.fov = clamp(state.fov * factor, 15, 130)
    }
    function look(dx, dy) {
        setTour(false)
        state.yaw = (state.yaw + dx) % 360
        state.pitch = clamp(state.pitch + dy, -90, 90)
    }
    const pointers = new Map()
    function distance() {
        const [a, b] = pointers.values()
        return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
    }
    canvas.onpointerdown = e => {
        if (e.button !== 0) return
        setTour(false)
        canvas.setPointerCapture(e.pointerId)
        pointers.set(e.pointerId, e)
    }
    canvas.onlostpointercapture = e => pointers.delete(e.pointerId)
    canvas.onpointermove = e => {
        const previous = pointers.get(e.pointerId)
        if (!previous) return
        const span = pointers.size > 1 ? distance() : 0
        pointers.set(e.pointerId, e)
        if (span) zoom(span / distance())
        else {
            const scale = state.fov / canvas.clientHeight
            look((previous.clientX - e.clientX) * scale, (e.clientY - previous.clientY) * scale)
        }
    }
    canvas.addEventListener('wheel', e => {
        e.preventDefault()
        zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? .04 : .0015), -.25, .25)))
    }, {passive:false})
    document.onkeydown = e => {
        if (e.metaKey || e.ctrlKey || e.altKey) return
        switch (e.key.toLowerCase()) {
            case 'h': toggle.click(); break
            case 'arrowleft': look(-4, 0); break
            case 'arrowright': look(4, 0); break
            case 'arrowup': look(0, 4); break
            case 'arrowdown': look(0, -4); break
            case '+': case '=': zoom(.9); break
            case '-': zoom(1/.9); break
            default: return
        }
        e.preventDefault()
    }
    let start, previous
    function frame(now) {
        start ??= now
        if (touring) state.yaw = (state.yaw + Math.min(now - (previous ?? now), 100) * .005) % 360
        previous = now
        engine.draw(state, (now - start) / 1000)
        requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
}

export async function exportViewer({state, code, mask, image, depth, name}) {
    const scene = {state:{...state}, name, vertex, paintVertex, paintFragment, source:fragment(code)}
    const [engine, photo, map, paint] = await Promise.all([
        read(new URL('./engine.js', import.meta.url)).then(r => r.text()),
        embed(image), embed(depth), mask && dataURL(new Blob([mask]))
    ])
    Object.assign(scene, {image:photo, depth:map, mask:paint})
    // Inline the engine's one dependency as shader strings. Fail if imports change.
    const runtime = engine.replace(/^import .* from ['"]\.\/base\.js['"];?/m, '')
    if (runtime === engine || /^\s*import\s/m.test(runtime) || /<\/script/i.test(runtime)) {
        throw new Error('Incompatible viewer runtime. Reload the editor and try again.')
    }
    // No scene data goes into executable JS, HTML attributes or markup.
    const json = JSON.stringify(scene).replace(/</g, '\\u003c')
    return new Blob([`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>Atelier 360°</title>
<style>
body{margin:0;background:#16191e;color:white;font:14px system-ui}
canvas{position:fixed;width:100%;height:100%;touch-action:none;cursor:grab}
canvas:active{cursor:grabbing}
#status,header,nav{position:fixed;left:50%;transform:translateX(-50%);background:#15181edb;border:1px solid #ffffff30;backdrop-filter:blur(18px);border-radius:18px}
#status,header{top:18px;text-align:center;padding:12px 20px;width:max-content;max-width:75vw}
strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
small{display:block;color:#d4d8df;margin-top:4px}
nav{display:flex;bottom:18px;padding:4px}
button,a{font:inherit;color:inherit;text-decoration:none;background:none;border:0;border-radius:13px;cursor:pointer;padding:11px clamp(9px,3vw,18px)}
button:hover,a:hover,[aria-pressed=true]{background:#ffffff28}
.quiet header,.quiet nav>:not(#toggle){display:none}
.quiet nav{left:auto;right:18px;transform:none;opacity:.65}
</style>
<canvas id="view" aria-label="Panorama. Use arrow keys to look around, plus and minus to zoom."></canvas>
<div id="status" role="status">Opening panorama…</div>
<div id="hud" hidden>
<header><strong id="name"></strong><small>Drag to look · Scroll or pinch to zoom</small></header>
<nav><button id="tour" aria-pressed="false">Tour</button><button id="home">Reset</button><a id="shader" download="panorama.frag" title="Download fragment shader">GLSL ↓</a><button id="toggle" aria-expanded="true" title="Toggle controls (H)">Hide</button></nav>
</div>
<script id="scene" type="application/json">`, json, `</script>
<script type="module">
const scene = JSON.parse(document.getElementById('scene').textContent)
const {vertex, paintVertex, paintFragment} = scene
const fragment = () => scene.source
`, runtime, '\n', play.toString(), `
play(scene).catch(e => { document.getElementById('status').textContent = e.message })
</script>
</html>`], {type:'text/html;charset=utf-8'})
}

import { fragment, paintFragment, paintVertex, vertex } from './base.js'

const rad = Math.PI / 180
const W = 1024, H = 512

function build(gl, vs, fs) {
    const program = gl.createProgram()
    try {
        for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
            const shader = gl.createShader(type)
            gl.shaderSource(shader, source)
            gl.compileShader(shader)
            gl.attachShader(program, shader)
            gl.deleteShader(shader) // Retained by the program until it is released.
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                const log = (gl.getShaderInfoLog(shader) || 'Shader compilation failed')
                    .replace(/\0/g, '')
                    .replace(/(ERROR|WARNING): 1:(\d+):/g, 'Line $2:')
                    .replace(/(ERROR|WARNING): 2:\d+:/g, 'Check style signature and closing braces:')
                throw new Error(log.trim())
            }
        }
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            throw new Error(gl.getProgramInfoLog(program) || 'Shader link failed')
        }
        const u = Object.create(null)
        const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS)
        for (let i = 0; i < count; i++) {
            const { name } = gl.getActiveUniform(program, i)
            u[name] = gl.getUniformLocation(program, name)
        }
        return { program, u, source: fs }
    } catch (error) {
        gl.deleteProgram(program)
        throw error
    }
}

export function createEngine(canvas) {
    const gl = canvas.getContext('webgl2', {
        alpha: false, depth: false, stencil: false, antialias: false
    })
    if (!gl) throw new Error('WebGL 2 is unavailable. Enable graphics acceleration or try another browser.')

    const sizeLimit = gl.getParameter(gl.MAX_TEXTURE_SIZE)
    const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')
    const stamp = build(gl, paintVertex, paintFragment)
    const fbo = gl.createFramebuffer()
    const tex = gl.TEXTURE_2D
    const basis = new Float32Array(9)
    let photo, depthMap, display, hasDepth = false, smoothLod = 0

    function texture(mips) {
        const t = gl.createTexture()
        gl.bindTexture(tex, t)
        gl.texParameteri(tex, gl.TEXTURE_WRAP_S, gl.REPEAT)
        gl.texParameteri(tex, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(tex, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
        gl.texParameteri(tex, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        return t
    }

    function upload(image, depth) {
        if (image && Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height) > sizeLimit)
            throw new Error(`This device supports images up to ${sizeLimit} pixels per side.`)
        const t = texture(true)
        try {
            gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, depth ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL)
            if (image) {
                gl.texImage2D(tex, 0, depth ? gl.R8 : gl.RGBA8, depth ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, image)
            } else {
                gl.texImage2D(tex, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1))
            }
            gl.generateMipmap(tex)
            if (!depth && anisotropy)
                gl.texParameterf(tex, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 4)
            if (gl.getError() !== gl.NO_ERROR) throw new Error('Unable to load texture. Try a smaller image.')
            return t
        } catch (error) {
            gl.deleteTexture(t)
            throw error
        }
    }

    const mask = texture(false)
    gl.texStorage2D(tex, 1, gl.RGBA8, W, H)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, mask, 0)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)

    function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight
        if (!w || !h) return
        const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4000000 / (w*h)))
        const width = Math.max(1, Math.round(w * scale))
        const height = Math.max(1, Math.round(h * scale))
        if (width !== canvas.width) canvas.width = width
        if (height !== canvas.height) canvas.height = height
    }

    function bind(unit, t, loc) {
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(tex, t)
        gl.uniform1i(loc, unit)
    }

    function camera(pass, s) {
        resize()
        gl.useProgram(pass.program)
        const u = pass.u
        const a = (s.yaw || 0)*rad, b = (s.pitch || 0)*rad
        const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b)
        basis.set([ca, 0, -sa, -sa*sb, cb, -ca*sb, sa*cb, sb, ca*cb])
        const extent = Math.tan((s.fov || 70) * rad/2)
        const shift = hasDepth && !s.original ? 0.035 * (s.depth || 0) : 0
        gl.uniformMatrix3fv(u.p_basis, false, basis)
        gl.uniform2f(u.p_extent, extent * canvas.width / canvas.height, extent)
        gl.uniform2f(u.p_offset, shift * (s.offsetX || 0), shift * (s.offsetY || 0))
        gl.uniform1f(u.p_smoothLod, smoothLod)
        bind(0, depthMap, u.p_depthMap)
        return u
    }

    return {
        setWorld(image, depthImage) {
            const next = upload(image, false)
            let nextDepth
            try {
                nextDepth = upload(depthImage, true)
            } catch (error) {
                gl.deleteTexture(next)
                throw error
            }
            gl.deleteTexture(photo)
            gl.deleteTexture(depthMap)
            photo = next
            depthMap = nextDepth
            hasDepth = !!depthImage
            smoothLod = hasDepth ? Math.max(0, Math.log2((depthImage.naturalWidth || depthImage.width)/768)) : 0
        },
        setCode(code) {
            const source = fragment(code)
            if (source === display?.source) return
            const next = build(gl, vertex, source)
            if (display) gl.deleteProgram(display.program)
            display = next
        },
        getSource() { return display?.source || '' },
        draw(s, time = 0) {
            if (!display || !photo) return
            const u = camera(display, s)
            gl.viewport(0, 0, canvas.width, canvas.height)
            bind(1, photo, u.p_photo)
            bind(2, mask, u.p_mask)
            gl.uniform2f(u.uResolution, canvas.width, canvas.height)
            gl.uniform1i(u.uWorld, s.shaderId ?? s.world ?? 0)
            gl.uniform1f(u.uTime, time)
            gl.uniform1f(u.uDetail, s.detail ?? 0.5)
            gl.uniform1f(u.uMotion, s.motion || 0)
            gl.uniform1i(u.p_original, !!s.original)
            gl.uniform1i(u.p_local, !!s.local)
            gl.uniform1i(u.p_sphere, !!s.sphere)
            gl.uniform1f(u.p_mix, s.mix ?? 1)
            gl.uniform1f(u.p_fog, hasDepth ? s.fog || 0 : 0)
            gl.uniform1f(u.p_relief, hasDepth ? s.relief || 0 : 0)
            gl.uniform1f(u.p_exposure, s.exposure || 0)
            const angle = (s.light || 0) * rad
            gl.uniform3f(u.p_sun, Math.sin(angle)*0.8, 0.6, Math.cos(angle)*0.8)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
        },
        paint(s, x, y, mode, radius, strength) {
            if (!photo || radius <= 0 || strength <= 0) return
            const u = camera(stamp, s)
            const channel = mode === 'glow' ? 0 : mode === 'mist' ? 1 : mode === 'style' ? 2 : 3
            gl.uniform2f(u.p_cursor, x, 1-y)
            gl.uniform1i(u.p_channel, channel)
            gl.uniform1f(u.p_chord2, (2 * Math.sin(radius * rad/2)) ** 2)
            gl.uniform1f(u.p_strength, strength)
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
            gl.viewport(0, 0, W, H)
            const erase = channel === 3
            gl.colorMask(erase || channel === 0, erase || channel === 1, erase || channel === 2, false)
            gl.disable(gl.DITHER)
            gl.enable(gl.BLEND)
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            gl.disable(gl.BLEND)
            gl.enable(gl.DITHER)
            gl.colorMask(true, true, true, true)
            gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        },
        getMask() {
            const bytes = new Uint8Array(W*H*4)
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
            gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
            gl.bindFramebuffer(gl.FRAMEBUFFER, null)
            return bytes
        },
        setMask(bytes) {
            if (bytes) {
                if (bytes.length !== W*H*4) throw new Error('Invalid paint mask dimensions')
                gl.bindTexture(tex, mask)
                gl.texSubImage2D(tex, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
            } else {
                gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
                gl.clearColor(0, 0, 0, 1)
                gl.clear(gl.COLOR_BUFFER_BIT)
                gl.bindFramebuffer(gl.FRAMEBUFFER, null)
            }
        },
        dispose() {
            gl.useProgram(null)
            gl.deleteFramebuffer(fbo)
            for (const t of [photo, depthMap, mask]) gl.deleteTexture(t)
            gl.deleteProgram(stamp.program)
            if (display) gl.deleteProgram(display.program)
        }
    }
}

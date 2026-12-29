import { atmosphere } from './styles.js'

const header = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`

// The triangle overhangs the viewport to avoid a diagonal interpolation seam.
const triangle = `
out vec2 vUV;
void p_vertex() {
    vUV = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(2.0 * vUV - 1.0, 0.0, 1.0);
}
`
export const vertex = header + triangle + 'void main() { p_vertex(); }'

// Shared by the display and the brush so a stamp lands on the displaced surface.
const camera = `
const float p_pi = 3.14159265359;
uniform sampler2D p_depthMap;
uniform mat3 p_basis;
uniform vec2 p_extent, p_offset;
uniform float p_smoothLod;

vec2 p_uv(vec3 d) {
    float h = length(d.xz);
    float yaw = h > 0.0000001 ? atan(d.x, d.z) : 0.0;
    return vec2(0.5 + yaw / (2.0*p_pi), 0.5 - atan(d.y, h) / p_pi);
}

float sampleDepth(vec3 dir) {
    return textureLod(p_depthMap, p_uv(dir), 0.0).r;
}

float p_softDepth(vec3 dir) {
    return textureLod(p_depthMap, p_uv(dir), p_smoothLod).r;
}

vec3 p_ray(vec2 uv) {
    return normalize(p_basis * vec3((uv * 2.0 - 1.0) * p_extent, 1.0));
}

vec3 p_surface(vec3 ray) {
    if (dot(p_offset, p_offset) < 1e-12) return ray;
    vec3 shift = p_basis * vec3(p_offset, 0.0);
    // Damped fixed-point iteration on inverse radial distance.
    float z = p_softDepth(ray);
    for (int i = 0; i < 3; i++)
        z = mix(z, p_softDepth(ray + shift*z), 0.6);
    return normalize(ray + shift*z);
}
`

export const paintVertex = header + triangle + camera + `
uniform vec2 p_cursor;
flat out vec3 p_center;
void main() {
    p_vertex();
    p_center = p_surface(p_ray(p_cursor));
}
`

export const paintFragment = header + `
in vec2 vUV;
flat in vec3 p_center;
out vec4 p_fragment;
uniform float p_chord2, p_strength;
uniform int p_channel;
void main() {
    // FBO row zero represents the north pole, like the source image data.
    float a = (vUV.x - 0.5) * 6.28318530718;
    float b = (0.5 - vUV.y) * 3.14159265359;
    vec3 delta = vec3(sin(a)*cos(b), sin(b), cos(a)*cos(b)) - p_center;
    float w = max(0.0, 1.0 - dot(delta, delta) / p_chord2);
    w = w*w * p_strength;
    p_fragment = vec4(float(p_channel == 0), float(p_channel == 1), float(p_channel == 2), w);
}
`

const display = `
in vec2 vUV;
out vec4 p_fragment;
uniform sampler2D p_photo, p_mask;
uniform vec2 uResolution;
uniform int uWorld;
uniform float uTime, uMotion, uDetail;
uniform bool p_original, p_local, p_sphere;
uniform float p_mix, p_relief, p_fog, p_exposure;
uniform vec3 p_sun;

vec3 sampleColor(vec3 dir) {
    vec2 uv = p_uv(dir);
    // Unwrap the footprint for mip selection across the longitude cut.
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= round(dx.x);
    dy.x -= round(dy.x);
    return textureGrad(p_photo, uv, dx, dy).rgb;
}

vec3 p_haze() {
    if (uWorld == 1) return vec3(0.92,0.53,0.39);
    if (uWorld == 2) return vec3(0.28,0.77,0.83);
    if (uWorld == 3) return vec3(0.98,0.79,0.62);
    return vec3(0.72,0.82,0.91);
}

vec3 p_illuminate(vec3 c, vec3 d, float z) {
    if (p_relief > 0.0) {
        vec3 tangent = p_sun - d*dot(p_sun,d);
        float slope = 8.0 * (p_softDepth(d - tangent*0.012)
                           - p_softDepth(d + tangent*0.012));
        float value = slope / sqrt(1.0 + slope*slope);
        c *= exp2(p_relief * (0.72*value + 0.35*dot(p_sun,d)*z));
    }
    return mix(c, p_haze(), 0.72 * p_fog * (1.0-z)*(1.0-z));
}
`

const main = `
void main() {
    vec3 ray;
    if (p_sphere) {
        float lon = (vUV.x - 0.5) * (2.0*p_pi);
        float lat = (vUV.y - 0.5) * p_pi;
        ray = normalize(vec3(sin(lon)*cos(lat), sin(lat), cos(lon)*cos(lat)));
    } else {
        ray = p_ray(vUV);
    }
    vec3 dir = (p_sphere || p_original) ? ray : p_surface(ray);
    // Preserve exact texel centers in a full-resolution panorama export.
    vec2 uv = p_sphere ? vec2(vUV.x, 1.0-vUV.y) : p_uv(dir);
    vec3 c = p_sphere ? texture(p_photo, uv).rgb : sampleColor(dir);
    if (p_original) {
        p_fragment = vec4(c, 1.0);
        return;
    }
    float z = textureLod(p_depthMap, uv, 0.0).r;
    vec3 brush = texture(p_mask, uv).rgb;
    float amount = p_mix * (p_local ? brush.b : 1.0);
    // Keep control flow uniform for styles using screen-space derivatives.
    if (p_mix > 0.0) c = mix(c, style(c, dir, z), amount);
    c = p_illuminate(c, dir, z);
    c = mix(c, p_haze(), brush.g * 0.75);
    c += brush.r * (0.45 * c + vec3(0.31,0.20,0.08));
    if (uMotion > 0.0) c = mix(c, ambient(c, ray, z), uMotion);
    // Approximate linear-light exposure while keeping zero EV an identity.
    p_fragment = vec4(clamp(c * exp2(p_exposure / 2.2), 0.0, 1.0), 1.0);
}
`

export function fragment(code) {
    return header + camera + display + atmosphere + '\n#line 1 1\n' + code +
        '\n#line 1 2\n' + main
}

import {living} from './living.js'

// Each preset expands to a complete, independently editable source string.
const luma = `
float stLight(vec3 c) {
    return dot(c, vec3(.25, .63, .12));
}
`

const edge = `
// Color gradient measured over a fixed angle on the sphere.
float stLine(vec3 d, float width) {
    vec3 axis = abs(d.y) < .99 ? vec3(0,1,0) : vec3(0,0,1);
    vec3 a = width * normalize(cross(axis, d));
    vec3 b = cross(d, a);
    vec3 x = sampleColor(normalize(d+a)) - sampleColor(normalize(d-a));
    vec3 y = sampleColor(normalize(d+b)) - sampleColor(normalize(d-b));
    return sqrt(dot(x,x) + dot(y,y)) * .58;
}
`

const grain = `
// A fine grain fixed to the surface. Fade when grains become subpixel.
float stGrain(vec3 p) {
    float footprint = max(length(dFdx(p)), length(dFdy(p)));
    vec3 h = fract(floor(p) * vec3(.1031,.1030,.0973));
    h += dot(h, h.yzx + 33.33);
    return (fract((h.x+h.y)*h.z) - .5) / max(1., footprint);
}
`

const waves = `
// Filter each axis separately. Blend projections to avoid a polar seam.
vec3 stStripes(vec3 p) {
    return cos(6.2831853 * p) * (1. - smoothstep(.24,.54,fwidth(p)));
}
vec3 stWeights(vec3 d) {
    vec3 w = d*d;
    w *= w;
    w *= w;
    return w / (w.x+w.y+w.z);
}
`

export const styles = [
  { id: 'original', name: 'Native', tune: 'Saturation', code: `vec3 style(vec3 color, vec3 dir, float nearDepth) {
    float gray = dot(color, vec3(.2126, .7152, .0722));
    return mix(vec3(gray), color, 2.*uDetail);
}` },
  { id: 'riso', name: 'Risograph', tune: 'Dot size', code: luma + waves + grain + `
// Three translucent inks on buff paper.
vec3 style(vec3 color, vec3 dir, float nearDepth) {
    vec3 d = dir;
    d.xy = mat2(.966,.259,-.259,.966) * d.xy;
    vec3 screen = stStripes(120.*exp2(2.-4.*uDetail)*d);
    float dots = dot(stWeights(d), screen.yzx + screen.zxy);
    float paper = stGrain(dir * 850.);
    float y = stLight(color) + .044*dots + .093*paper;
    float heat = color.r - color.b;
    // Offset the red plate slightly along the equator.
    vec3 offset = .0032*vec3(dir.z,0.,-dir.x);
    float slip = stLight(sampleColor(normalize(dir+offset)) - sampleColor(dir));
    float blue = 1.-smoothstep(.18,.69,y+.50*heat);
    float red = 1.-smoothstep(.14,.78,y+slip-.65*heat);
    float yellow = smoothstep(-.01,.34,heat+.14) * (1.-smoothstep(.63,.95,y));
    vec3 print = vec3(1.,.966,.864);
    print *= mix(vec3(1),vec3(.09,.56,.86),blue);
    print *= mix(vec3(1),vec3(.99,.19,.47),red);
    print *= mix(vec3(1),vec3(1.,.83,.23),yellow);
    print *= .46+.54*smoothstep(.01,.32,y);
    return print + .067*paper;
}` },
  { id: 'gold', name: 'Gold leaf', tune: 'Foil coverage', code: luma + edge + grain + `
// Edges and lit planes catch hammered brass against peacock lacquer.
vec3 style(vec3 color, vec3 dir, float nearDepth) {
    float y = stLight(color);
    float vein = smoothstep(.085,.32,stLine(dir,.0015));
    float flakes = stGrain(dir*650.) + .45*stGrain(dir*157.);
    float plate = smoothstep(.54,.77,y+.8*(uDetail-.5)+.26*(color.r-color.b)+.08*flakes);
    vec3 lacquer = vec3(.014,.019,.031) + y*y*vec3(.10,.53,.57) + color*.07;

    float bend = dot(dir,vec3(21.,-9.,17.)) + 2.*sin(dir.y*14.);
    float shine = .51 + .19*sin(bend) + .37*flakes + .54*(y-.48);
    vec3 foil = mix(vec3(.36,.13,.025),vec3(1.,.79,.33),smoothstep(.04,.68,shine));
    foil = mix(foil,vec3(1.,.97,.74),smoothstep(.68,.93,shine));
    return mix(lacquer,foil,max(plate,vein*.92));
}` },
  { id: 'ink', name: 'Cel ink', tune: 'Ink width', code: luma + edge + `
// Posterized light, violet shadows and a variable dark contour.
vec3 style(vec3 color, vec3 dir, float nearDepth) {
    float y = stLight(color);
    float tone = clamp(y*6.6-.22,0.,6.);
    float ramp = (floor(tone) + smoothstep(.40,.60,fract(tone))) / 6.;
    vec3 fill = mix(vec3(.086,.063,.18), vec3(1.,.979,.845), mix(ramp,y,.21));
    fill += 1.35 * (color-y);
    float stroke = smoothstep(.078,.235,stLine(dir,.0022*exp2(4.*uDetail-2.)));
    return mix(clamp(fill,0.,1.),vec3(.045,.028,.095),stroke*.92);
}` },
  { id: 'cyan', name: 'Blueprint', tune: 'Pencil width', code: luma + edge + waves + grain + `
float stGrid(vec3 d, float frequency) {
    vec3 p = d*frequency;
    vec3 width = max(vec3(.001),fwidth(p));
    vec3 lines = 1.-smoothstep(vec3(.13),vec3(.93),abs(fract(p+.5)-.5)/width);
    lines *= 1.-smoothstep(.08,.25,width);
    return dot(stWeights(d), max(lines.yzx,lines.zxy));
}

vec3 style(vec3 color, vec3 dir, float nearDepth) {
    float y = stLight(color);
    vec3 wash = vec3(.016,.065,.225) + vec3(.08,.49,.61)*y;
    wash += .048*stGrain(dir*780.);
    float grid = .105*stGrid(dir,40.) + .128*stGrid(dir,8.);
    float pencil = smoothstep(.028,.205, stLine(dir,.0014*exp2(4.*uDetail-2.)));
    return mix(wash,vec3(.88,.995,1.),max(grid,pencil));
}` },
  { id: 'weave', name: 'Tapestry', tune: 'Stitch size', code: luma + waves + grain + `
// Crossing yarns alternate over and under at each stitch.
vec3 style(vec3 color, vec3 dir, float nearDepth) {
    vec3 yarn = dir * 138.*exp2(2.-4.*uDetail);
    vec3 thread = stStripes(yarn);
    vec3 parity = stStripes(yarn*.5);
    vec3 over = parity.yzx * parity.zxy;
    vec3 height = mix(thread.yzx,thread.zxy,.5+.5*over);
    vec3 w = stWeights(dir);
    float fiber = dot(w,height) + .42*stGrain(dir*765.);
    float y = stLight(color);
    float warmth = smoothstep(-.21,.23,color.r-color.b);
    vec3 dark = mix(vec3(.025,.06,.115),vec3(.145,.025,.083),warmth);
    vec3 dye = mix(vec3(.035,.57,.52),vec3(.82,.26,.12),warmth);
    vec3 silk = mix(dark,dye,smoothstep(.02,.56,y));
    silk = mix(silk,vec3(.99,.82,.49),smoothstep(.43,.96,y));
    silk += .29*(color-y) + dot(w,over)*vec3(.06,.015,-.03);
    return silk * (1.+.27*fiber) + .041*fiber;
}` },
  { id: 'pastel', name: 'Soft pastel', tune: 'Chalk dust', code: luma + grain + `
// Broken diagonal chalk marks over a lavender ground.
vec3 style(vec3 color, vec3 dir, float nearDepth) {
    vec3 p = dir;
    p.xy = mat2(.79,-.61,.61,.79) * p.xy;
    float dust = stGrain(p*vec3(67.,436.,183.)) + stGrain(dir*712.);
    float y = stLight(color);
    float warmth = smoothstep(-.24,.28,color.r-color.b);
    vec3 chalk = mix(vec3(.55,.82,.86),vec3(1.,.62,.62),warmth);
    vec3 draw = mix(vec3(.24,.19,.42),chalk,smoothstep(.0,.53,y));
    draw = mix(draw,vec3(1.,.976,.85),smoothstep(.41,.9,y));
    return draw + .32*(color-y) + .194*uDetail*dust;
}` },
]
styles.push(living)

// Moving latitude/longitude lattice. Shapes fit inside their own cells,
// so each fragment only checks one candidate per layer. Wrap the seed
// at the dateline and attenuate before polar cells become too narrow.
export const atmosphere = `
vec3 atSeed(vec2 cell) {
    vec3 p = fract(cell.xyx * vec3(.1031,.1030,.0973));
    p += dot(p, p.yxz+33.33);
    return fract((p.xxy+p.yzz)*p.zyx);
}

vec3 atLayer(vec2 angle, float ring, float pixel, float cells, float speed) {
    vec2 drift = vec2(.082,.045);
    if (uWorld == 1) drift = vec2(.045,.38);
    if (uWorld == 2) drift = vec2(-.016,.22);
    if (uWorld == 3) drift = vec2(1.45,.13);

    vec2 uv = angle*cells - drift*(speed*uTime);
    vec2 cell = floor(uv);
    vec3 r = atSeed(vec2(mod(cell.x,cells),cell.y+cells));
    if (r.z < .73) return vec3(0.);
    float t = r.y*63. + uTime*(.5+r.x);
    vec2 p = fract(uv)-.5 - .43*(r.xy-.5);
    p -= .071*vec2(sin(t),cos(t*.69));
    // Suppress any contribution at cell boundaries.
    float fade = 1.-smoothstep(.17,.21,max(abs(p.x),abs(p.y)));
    p.x *= ring;
    float aa = max(.001,pixel*cells);
    float pulse = .5+.5*cos(t*1.43);
    float radius = .012+.016*r.x;
    vec3 tint = vec3(.44,.92,1.);

    if (uWorld == 1) {
        p.y *= .56;
        tint = mix(vec3(1.,.19,.012),vec3(1.,.76,.18),r.y);
    } else if (uWorld == 2) {
        // Bright upper rim and a cool reflection below it.
        float bubble = radius*2.65;
        float rim = 1.-smoothstep(0.,max(.011,aa),abs(length(p)-bubble));
        float glint = clamp(dot(p,vec2(-.72,.69))/bubble,-1.,1.);
        vec3 pearl = vec3(.26,.75,.86)*(.22+.24*glint*glint);
        pearl += .69*smoothstep(.76,.93,glint);
        return pearl*fade*rim*min(1.,.013/aa);
    } else if (uWorld == 3) {
        p.y -= .09*p.x;
        p.x *= .16;
        radius *= .49;
        tint = vec3(1.,.86,.52)*.68;
    } else if (uWorld == 4) {
        tint = vec3(.88,.92,1.);
    }

    float width = max(radius,aa*.63);
    float d2 = dot(p,p)/(width*width);
    float glow = exp2(-2.*d2) + .13*exp2(-.18*d2);
    if (uWorld == 0) {
        vec2 crosshair = abs(p)/width;
        float arm = min(crosshair.x,crosshair.y);
        glow += .43*pulse*exp2(-arm*arm*8.-.095*d2);
    }
    return tint * fade * glow * (.28+.72*pulse) * radius/width;
}

vec3 ambient(vec3 color, vec3 dir, float nearDepth) {
    float pixel = max(length(dFdx(dir)),length(dFdy(dir))) / 6.2831853;
    float ring = length(dir.xz);
    if (ring < .3) return color;
    vec2 angle = vec2(atan(dir.x,dir.z),atan(dir.y,ring)) / 6.2831853;
    vec3 flecks = atLayer(angle,ring,pixel,66.,1.);
    flecks += .69*(1.-.79*nearDepth)*atLayer(angle,ring,pixel,107.,.74);
    return color + flecks*smoothstep(.3,.7,ring)*(1.-.45*color);
}`

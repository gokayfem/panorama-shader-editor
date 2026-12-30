export const living = {
  id: 'living', name: 'Living', tune: 'Light intensity',
  code: `
vec2 lvSeed(vec2 tile) {
    vec3 h = fract(tile.xyx * vec3(.1031,.1030,.0973));
    h += dot(h,h.yzx + 33.33);
    return fract((h.xx + h.yz) * h.zy);
}

float lvLine(float d, float width, float pixel) {
    float w = max(width, pixel);
    return (1.-smoothstep(0.,w,abs(d))) * width/w;
}

// A stereographic sky chart. Nearby stars form short chains.
float lvChart(vec2 p, float t) {
    float px = max(length(dFdx(p)),length(dFdy(p)));
    float light = 0.;
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) {
        vec2 cell = floor(p) + vec2(i,j);
        vec2 h = lvSeed(cell);
        vec2 a = cell + .1 + .8*h - p;
        float r = length(a);
        float pulse = .68 + .32*sin(t*2. + 73.*h.y);
        light += pulse * (2.*lvLine(r,.034,px) + .28*exp(-17.*r)
               + .6*lvLine(min(abs(a.x),abs(a.y)),.012,px)*exp(-14.*r));
        vec2 stepDir = h.x > h.y ? vec2(1,0) : vec2(0,1);
        vec2 b = stepDir + .8*(lvSeed(cell+stepDir)-h);
        float along = clamp(-dot(a,b)/dot(b,b),0.,1.);
        light += .36*lvLine(length(a+b*along),.013,px)
               * (1.-smoothstep(.85,1.22,length(b))) * pulse;
    }
    return light;
}

// Project a moving network of curved light ridges onto the seabed.
float lvRipple(vec2 p, float t) {
    p += .19*sin(p.yx*2.6+t) + .08*sin(p*5.-t*1.4);
    float a=9., b=9.;
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) {
        vec2 cell = floor(p) + vec2(i,j);
        vec2 v = cell + .5 + .33*sin(6.283*lvSeed(cell)+t) - p;
        float r = dot(v,v);
        b = min(b,max(a,r));
        a = min(a,r);
    }
    float gap = b-a;
    return lvLine(gap,.12,fwidth(gap)) + .4*exp(-8.*gap);
}

float lvWarm(vec3 c) {
    return smoothstep(.12,.62,c.r-c.b) * c.r;
}

vec3 lvLight(vec3 c, vec3 d, float z) {
    float t = uTime;
    vec3 gold = vec3(1.,.76,.37);
    vec2 floorPos = d.xz / (.42 + max(0.,-d.y));
    if (uWorld == 0) {
        float sky = smoothstep(.15,.45,d.y)*(1.-smoothstep(.01,.07,z));
        float stars = lvChart(10.*d.xz/(1.+max(d.y,0.)),t);
        float wave = sin(140.*floorPos.y+4.*sin(13.*floorPos.x+t)-t*2.);
        float flicker = pow(.5+.5*cos(28.*floorPos.x+wave+t),5.);
        float water = smoothstep(.02,.15,-d.y)*(1.-smoothstep(.35,.6,z));
        return c + vec3(.76,.88,1.)*sky*stars
                 + gold*water*flicker*smoothstep(.9,1.,wave)*.44;
    }
    if (uWorld == 1) {
        // Mip levels gather warm light into two soft halos.
        vec2 uv = p_uv(d);
        float a = lvWarm(textureLod(p_photo,uv,3.5).rgb);
        float b = lvWarm(textureLod(p_photo,uv,5.).rgb);
        float pulse = .70+.30*sin(1.8*t+9.*d.x+6.*d.z);
        float high = .3+.7*smoothstep(-.15,.27,d.y);
        return c*vec3(.91,.87,.98)
             + high*pulse*(vec3(1.,.35,.07)*(.55*a+.82*b)
                         + gold*.34*lvWarm(c));
    }
    if (uWorld == 3) {
        // Tilted circles with bright travelling tips.
        float arcs = 0.;
        for(int i=0;i<3;i++) {
            float k = float(i);
            float orbit = d.y - (.76+k*.031)*d.z + .23 + (.25-.32*k)*d.x;
            float phase = .27*t + 2.2*k;
            float beam = pow(.5+.5*dot(normalize(d.xz+.00001),
                                          vec2(sin(phase),cos(phase))),12.);
            arcs += (.27 + beam)*(lvLine(orbit,.004,fwidth(orbit))+.24*exp(-90.*abs(orbit)));
        }
        vec2 p = floorPos;
        float ridge = 93.*p.y + 6.*sin(3.*p.x+p.y) + 2.*sin(8.*p.y-t);
        float gust = pow(.5+.5*sin(8.*p.x+28.*p.y-3.*t),6.);
        float trails = gust * lvLine(sin(ridge),.29,fwidth(ridge));
        return c*vec3(.95,.87,.91) + gold*(trails*smoothstep(.05,.25,-d.y)
             + arcs*smoothstep(.06,.22,d.y)*(1.-smoothstep(.02,.12,z)));
    }

    // Sweeping bands of sunshine on foliage and warm cloud edges.
    if (uWorld == 5 || uWorld == 6) {
        float wash = sin(12.*d.x+3.*sin(7.*d.z)+2.*z-.68*t);
        float mask = uWorld==5 ? smoothstep(.02,.25,c.g-c.b) : lvWarm(c);
        return c + gold * mask * (.025+.13*wash);
    }
    if (uWorld >= 7 && uWorld <= 9) {
        float water = smoothstep(.04,.29,min(c.g,c.b)-c.r)
                    * (1.-smoothstep(-.06,uWorld==8 ? .45 : .08,d.y));
        return c+vec3(.62,1.,.91)*water*.22*lvRipple(9.*floorPos,.77*t);
    }

    // Reef and custom panoramas. Fan rays out from the surface.
    vec3 axis = normalize(vec3(-.42,1.,.24));
    vec3 side = cross(d,axis);
    vec3 q = side / max(.12,length(side));
    float s = 21.*q.z+10.*q.x+.45*t;
    float shaft = pow(.5+.5*sin(s+1.4*sin(s*1.7-.7*t)),3.);
    shaft *= smoothstep(-.4,.9,dot(d,axis)) * (1.-z*.7);
    vec2 p = 5.*d.xz/(.84-.53*d.y+.22*z);
    float ripple = lvRipple(p,.76*t);
    float surface = max(smoothstep(.055,.32,z),smoothstep(0.,.35,-d.y));
    surface *= 1.-smoothstep(.25,.64,d.y);
    float glow = .68+.32*sin(2.*p.x+p.y-t);
    return c*vec3(.74,.86,.94) + vec3(.65,1.,.93)
         * (.19*shaft + (.18+.33*c)*ripple*surface*glow);
}
vec3 style(vec3 color, vec3 dir, float nearDepth) {
    return mix(color, lvLight(color, dir, nearDepth), 2.*uDetail);
}
`
}

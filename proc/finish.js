import {head} from './shaders.js'
export const looks=['Atelier','Gold leaf','Blueprint','Woodcut','Risograph','Moonlight','Clay']
export const finish=`// c is the lit RGB world. e measures a local edge; uv is the screen coordinate.
vec3 finish(vec3 c, float e, vec2 uv){
    float y=dot(c,vec3(.26,.63,.11)), heat=c.r-c.b;
    float line=smoothstep(.065,.5,e);
    vec2 paper=gl_FragCoord.xy;
    float grain=engHash(paper)-.5;
    if(engStyle==1){
        float shine=.68+.18*sin(uv.x*18.+sin(uv.y*8.))+.11*grain;
        vec3 gold=mix(vec3(.48,.15,.02),vec3(1.,.83,.4),shine)+max(y-.65,0.)*.6;
        vec3 ink=vec3(.012,.02,.03)+c*.04+y*y*vec3(.06,.48,.46);
        return mix(ink,gold,max(line*.85,smoothstep(.57,.76,y+.17*heat+.05*grain)));
    }
    if(engStyle==2){
        vec2 grid=mod(paper,36.);
        float rule=1.-step(1.,min(grid.x,grid.y));
        vec3 wash=vec3(.025,.09,.27)+y*vec3(.08,.42,.55);
        return mix(wash,vec3(.9,.99,1.),max(.12*rule,smoothstep(.032,.31,e)))+.026*grain;
    }
    if(engStyle==3){
        float bands=y*7.;
        float flatTone=(floor(bands)+smoothstep(.43,.57,fract(bands)))/7.;
        vec3 fill=mix(vec3(.1,.055,.18),vec3(1,.98,.84),flatTone)+1.12*(c-y);
        float hatch=smoothstep(.4,.94,sin(dot(paper,vec2(1.,1.4))));
        return mix(fill,vec3(.035,.02,.09),max(.9*line,.25*hatch*(1.-y)))+.028*grain;
    }
    if(engStyle==4){
        vec2 dots=cos(rot(.26)*paper*1.4);
        y+=.043*(dots.x+dots.y)+.075*grain;
        vec3 print=vec3(1.,.961,.845);
        print*=mix(vec3(.08,.51,.77),vec3(1),smoothstep(.17,.7,y+.55*heat));
        print*=mix(vec3(.99,.17,.4),vec3(1),smoothstep(.1,.78,y-.55*heat));
        print*=mix(vec3(1.,.86,.23),vec3(1),smoothstep(.4,.95,y-.22*heat));
        return print*(.58+.42*smoothstep(.04,.27,y))+.068*grain;
    }
    if(engStyle==5){
        vec3 blue=vec3(.028,.02,.095)+pow(y,1.5)*vec3(.22,.66,.83);
        return mix(blue,vec3(1.,.8,.5),smoothstep(.76,1.,y+.13*heat));
    }
    return c;
}`
export function composite(code=finish){
    return head+`
uniform sampler2D engScene,engGlow,engAir;
uniform int engMedium;
uniform int engStyle;
uniform float engMix,engExposure,engBloom;
in vec2 engUV;
out vec4 engPixel;
vec3 engColor(vec2 uv){return 2.*texture(engScene,uv).rgb;}
#line 1 5
`+code+`
#line 1 0
void main(){
    vec2 uv=engUV;
    vec3 c=engColor(uv);
    vec3 halo=textureLod(engGlow,uv,1.1).rgb*.68
             +textureLod(engGlow,uv,2.6).rgb*.66
             +textureLod(engGlow,uv,4.3).rgb*.66;
    float ao=textureLod(engGlow,uv,.45).a;
    vec3 sunTint=engMedium==2?vec3(.105,.207,.24):vec3(.353,.176,.074);
    vec3 air=engMedium==0?vec3(0.):sunTint*textureLod(engAir,uv,.88).r;
    c=(c*ao+air+engBloom*halo)*exp2(engExposure*.455);
    // Gentle shoulder for specular highlights. Keep detail below white.
    float lum=dot(c,vec3(.22,.70,.08));
    c*=mix(.79,1.04,smoothstep(.015,.58,lum));
    c=max(vec3(0.),c);
    vec3 high=max(c-.78,0.);
    c=min(c,vec3(.78))+.24*high/(high+.24);
    vec2 px=.9/vec2(textureSize(engScene,0));
    float e=0.;
    if (${code===finish?'engStyle>=1 && engStyle<=3':'true'}) {
    vec3 dx=engColor(uv+vec2(px.x,0))-engColor(uv-vec2(px.x,0));
    vec3 dy=engColor(uv+vec2(0,px.y))-engColor(uv-vec2(0,px.y));
    e=sqrt(dot(dx,dx)+dot(dy,dy))*.57;
    }
    c=mix(c,finish(c,e,uv),engMix);
#ifndef PANORAMA
    c*=1.035-.31*dot(uv-.5,uv-.5);
#endif
    engPixel=vec4(c+.009*(engHash(gl_FragCoord.xy)-.5),1.);
}`
}

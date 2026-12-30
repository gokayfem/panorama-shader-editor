export const head = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
const float PI=3.14159265359, TAU=6.28318530718;
uniform float engClay;
uniform float uTime,uFog,uSeed,uP[8];
uniform vec3 uEye,uSun;
// xyz = surface hit, w = scene time (-1 for unused slots).
uniform vec4 uTouches[8];
// Instance edit in the vertex stage. Already applied to positions in shade().
vec4 engTransform=vec4(0.,0.,0.,1.);
// Periodic smooth value noise. Mip levels average unresolved material detail.
uniform highp sampler3D engNoise;
float grain3(vec3 p){
    vec3 f=fract(p);
    return texture(engNoise,(floor(p)+.5+f*f*(3.-2.*f))/32.).r;
}
uniform mat4 engVP,engLight,engMirror;
uniform int engGroup,engPass;
mat2 rot(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
float hash(float p){
    vec3 q=fract(p*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float engHash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 a=floor(p), t=fract(p);
    t=t*t*(3.-2.*t);
    return mix(mix(engHash(a),engHash(a+vec2(1,0)),t.x),
               mix(engHash(a+vec2(0,1)),engHash(a+1.),t.x),t.y);
}
float fbm(vec2 p){
    float f=0., w=8./15.;
    for(int j=0;j<4;j++){
        f+=w*noise(p);
        p=mat2(1.64,1.21,-1.21,1.64)*p+7.27;
        w*=.5;
    }
    return f;
}
`

export const screenVS=head+`
out vec2 engUV;
void main(){
    engUV=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(engUV*2.-1.,1.,1.);
}`

const modelVS=`
uniform ivec2 engGrid;
#ifdef ENG_CACHED
layout(location=0) in vec3 engCachedPos;
layout(location=1) in vec3 engCachedData;
#endif
out vec2 engUV;
out vec3 engPos,engData;
flat out int engID,engPart;
uniform int engEditCount,engEditIDs[24];
uniform vec4 engEdits[24];
void main(){
    int stride=engGrid.x+1;
#ifdef ENG_CACHED
    int count=stride*(engGrid.y+1);
    int local=gl_VertexID%count;
    engUV=vec2(local%stride,local/stride)/vec2(engGrid);
    engID=gl_VertexID/count;
    engPos=engCachedPos;
    engData=engCachedData;
#else
    engUV=vec2(gl_VertexID%stride,gl_VertexID/stride)/vec2(engGrid);
    engID=gl_InstanceID;
#endif
    engPart=part(engGroup,engID);
    if(engEditCount>0 && engPart>0){
        for(int j=0;j<engEditCount;j++){
            if(engEditIDs[j]!=engPart)continue;
            vec4 edit=engEdits[j];
            // A deformable surface can revert to its resting shape when hidden.
#ifndef ENG_KEEP_HIDDEN
#define ENG_KEEP_HIDDEN(g) false
#endif
            if(edit.w==0. && !ENG_KEEP_HIDDEN(engGroup)){
                gl_Position=vec4(2.,2.,2.,1.);
                return;
            }
            engTransform=edit;
            break;
        }
    }
#ifndef ENG_CACHED
    engPos=model(engGroup,engID,engUV,engData);
#endif
    engPos.y*=engTransform.w;
    engPos+=engTransform.xyz;
    gl_Position=engVP*vec4(engPos,1.);
}`

const skyFS=`
uniform mat3 engRay;
in vec2 engUV;
out vec4 engPixel;
void main(){
    vec3 ray=normalize(engRay*vec3(engUV*2.-1.,1.));
    engPixel=vec4(mix(sky(ray),vec3(.81,.78,.7)-.32*ray.y,engClay)*.5,1.);
}`

const functions=`
uniform sampler2D engRef,engBehind;
uniform highp sampler2DShadow engShadow;
uniform float engShadowStep;
vec3 reflection(vec3 p,vec2 warp){
    vec4 q=engMirror*vec4(p,1.);
    return 2.*texture(engRef,.5+.5*q.xy/max(q.w,.001)+warp).rgb;
}
// Dense foreground mist can suppress depth discontinuities in contact shading.
float engVeil=0.;
float engVisibility(vec3 p,vec3 n){
    vec3 facing=dot(n,uSun)>=0.?n:-n;
    vec3 q=(engLight*vec4(p+engShadowStep*(.55*facing+.23*uSun),1.)).xyz*.5+.5;
    float edge=max(abs(q.x-.5),abs(q.y-.5));
    if(edge>.498 || q.z<=0. || q.z>=1.)return 1.;
    float value=0.;
    for(int i=0;i<4;++i){
        vec2 off=vec2(i%2,i/2)-.5;
        value+=texture(engShadow,q+vec3(off/2048.,0.));
    }
    return mix(value*.25,1.,smoothstep(.43,.498,edge));
}`

const modelFS=`
in vec2 engUV;
in vec3 engPos,engData;
flat in int engID,engPart;
uniform int engSelected;
out vec4 engPixel;
void main(){
    vec3 v=normalize(uEye-engPos);
    vec3 nn=cross(dFdx(engPos),dFdy(engPos));
    vec3 n=normalize(nn+vec3(0.,1e-16,0.));
    if(dot(n,v)<0.)n=-n;
    if(engPass==1 && engPos.y<-.012)discard;
    float vis=engVisibility(engPos,n);
    vec3 c=shade(engGroup,engID,engUV,engData,engPos,n,v,vis);
    // Run shade before encoding the ID to respect material cutouts.
    if(engPass==3){
        // Encode both ID and linear camera-space depth, including ID zero (ground).
        int z=int(clamp(round(128./gl_FragCoord.w),1.,65535.));
        engPixel=vec4(engPart&255,engPart>>8,z&255,z>>8)/255.;
        return;
    }
    vec3 clay=vec3(.44,.39,.38)+.15*n.y+vec3(.55,.48,.37)*max(0.,dot(uSun,n))*vis;
    clay=mix(clay,vec3(.81,.78,.7),1.-exp(-.009*uFog*length(uEye-engPos)));
    c=mix(c,clay,engClay);
    if(engSelected>0 && engPart==engSelected)
        c=mix(c,vec3(1.48,1.01,.28),.20+.24*pow(1.-clamp(dot(n,v),0.,1.),3.));
    // Spare color channel carries logarithmic view depth for contact shading.
    engPixel=vec4(.5*c, mix(clamp(log2(2.+1./gl_FragCoord.w)*.125,0.,1.),1.,engVeil));
}`

const section=(id,code)=>'\n#line 1 '+id+'\n'+code+'\n'
export function sources(scene){
    const common=head+section(1,scene.common)
    const vertex=common+section(6,scene.parts || 'int part(int g,int i){return 0;}')+section(2,scene.vertex)+section(0,modelVS)
    const bg=common+section(3,scene.sky)
    return {
        vertex,
        depth:head+'void main(){}',
        sky:bg+section(0,skyFS),
        fragment:bg+section(0,functions)+section(4,scene.fragment)+section(0,modelFS)
    }
}

export const extract=head+`
uniform sampler2D engScene;
in vec2 engUV;
layout(location=0) out vec4 engPixel;
layout(location=1) out float scattering;
uniform mat3 engRay;
uniform int engMedium;
uniform highp sampler2DShadow engShadow;

float sunlight(float depth){
    if(engMedium==0 || uFog<=0. || engClay>=1.)return 0.;
    vec3 ray=engRay*vec3(2.*engUV-1.,1.);
    float len=length(ray);
    ray/=len;
    // A forward lobe in dusty air, a wider one for the submarine garden.
    bool reef=engMedium==2;
    float mu=dot(ray,uSun);
    float phase=reef?.21+.5*max(0.,mu):.055/(1.064-mu);
    float radius=reef?18.:43.;
    float dist=min(radius,(exp2(8.*depth)-2.)*len);
    vec3 p0=(engLight*vec4(uEye,1.)).xyz*.5+.5;
    vec3 stepSize=(engLight*vec4(ray,0.)).xyz*(dist/24.);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec3 p=p0+stepSize*jitter;
    float sum=0.;
    // Integrate sun visibility with 12 staggered probes per quarter-res pixel.
    for(int j=0;j<12;j++){
        float fade=smoothstep(.40,.49,max(abs(p.x-.5),abs(p.y-.5)));
        sum+=mix(texture(engShadow,p),1.,fade);
        p+=stepSize;
    }
    return (1.-engClay)*uFog*phase*(sum/12.)*min(1.,dist/radius);
}
void main(){
    vec2 px=1./vec2(textureSize(engScene,0));
    vec3 sum=vec3(0);
    float z=0.;
    for(int i=0;i<4;i++){
        vec4 tap=texture(engScene,engUV+px*vec2(2*(i%2)-1,2*(i/2)-1));
        vec3 c=tap.rgb*2.;
        z+=tap.a*.25;
        sum+=c*smoothstep(.82,1.3,max(max(c.r,c.g),c.b));
    }
    scattering=sunlight(z);
    // Paired horizon estimates cancel slopes. Taper large depth jumps to
    // avoid dark fringes around foreground silhouettes. Share the bloom pass.
    float occlusion=0.;
    if(z<.82){
        vec2 axis=vec2(.91,.414);
        float radius=clamp(.17*exp2(-8.*z),.005,.035);
        for(int i=0;i<6;i++){
            vec2 delta=px/px.y*axis*radius*(1.+float(i%2)*1.77);
            vec2 dz=z-vec2(texture(engScene,engUV+delta).a,texture(engScene,engUV-delta).a);
            vec2 h=dz*inversesqrt(dz*dz+.000025);
            h*=1.-smoothstep(.015,.038,dz);
            occlusion+=max(0.,h.x+h.y-.24);
            axis=mat2(.866,.5,-.5,.866)*axis;
        }
    }
    engPixel=vec4(sum*.125,1.-min(.32,.058*occlusion));
}`

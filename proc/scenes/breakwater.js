import {ink,pigment,clouds,size} from './pigment.js'

export default {
 id:'breakwater',name:'Breakwater',
 camera:[1.5,2.55,-29,1,8,72],views:[[-6,5,2,154,7,70],[26,27,23,-123,-27,68]],
 sun:[.42,.5,1],shadow:75,finish:ink,sky:clouds(true),
 params:[size('Swell'),['Lip curl',.58,1.19,1,.01],size('Road bend'),size('Spray')],
 groups:[[0,24,384,1,1],[1,176,384,2,1],[2,330,4,1],[3,11,10,158],[4,4,3,6300,1],[5,5,12,1620,1],[6,9,10,88]],
 staticGroups:[2,3,6],labels:['Breaker','Causeway','Island'],
 parts:`int part(int g,int i){return g==1||g==4||g==5?1000+i%2:g==2?2000:g==3||g==6?3000+i%2:0;}`,
 common:pigment+`
float path(float z){return 3.65*uP[2]*sin(.142*(z+29.));}
// Use the same row coordinates on all three strips, including the sparse horizon.
float seaZ(float t){
 float v=2.*t-1.;
 return 87.*v+sign(v)*204.*pow(max(0.,(abs(v)-.79)/.21),3.);
}
float waterY(vec2 p){
 float chop=.104*sin(1.28*p.x+.46*p.y+1.5*uTime)+.086*sin(.71*p.y-.42*p.x+uTime)
        +.047*sin(p.x*1.87-.3*p.y+.81*uTime);
 return chop*(1.-smoothstep(45.,88.,max(abs(p.x)*1.5,abs(p.y))));

}
vec2 normalArc(float a){return vec2(sin(a),-cos(a));}
vec2 bezier(vec2 a,vec2 b,vec2 c,vec2 d,float t){
 float v=1.-t;
 return v*v*(a*v+3.*b*t)+t*t*(3.*c*v+d*t);
}
// Section parameter runs out from |x|=2, over a rolling lip, down the
// shoulder to the horizon. No sea plane passes underneath the curl.
vec3 breaker(int k,float z,float s,out vec3 data){
 float side=float(2*k-1);
 float localZ=z-engTransform.z;
 float phase=(.171+.015*side)*localZ+side*1.19+uTime*.51;
 phase+=.46*cos(phase*.56);
 float swell=.5+.5*cos(phase);
 // The lip pitches after the swell builds. Only a pitching section sheds spray.
 float pitch=smoothstep(.09,.89,.5+.5*cos(phase-.48));
 float r=(1.94+swell*(5.28+.38*sin(localZ*.81+phase)))*uP[0];
 float endAngle=clamp(2.54+(1.45*pitch+.061*sin(localZ*2.6+uTime))*uP[1],2.42,4.26);
 float extent=(1.-smoothstep(44.,72.,abs(localZ)))*step(.001,engTransform.w);
 // Between sets, unroll the crest to a low shoulder instead of a standing wall.
 extent*=mix(.25,1.,smoothstep(.015,.53,swell));
 float strength=extent*smoothstep(2.75,3.93,endAngle)*smoothstep(1.2,4.3,r);
 float run=max(3.,6.26+side*(engTransform.x+1.28*sin(localZ*.097))+.34*r);
 vec2 center=vec2(run,r);
 float lip=.27+.056*r;
 vec2 tip=normalArc(endAngle);
 float shoulder=min(2.17,endAngle-.17);
 float reach=run+4.35*r;
 vec2 pos;
 // Stable material distance follows the sheet even where x doubles back.
 float face=.54*r*endAngle+8.;
 float bend=PI*lip;
 float back=(endAngle-shoulder)*(r+2.*lip);
 float slope=r*4.;
 float travel;
 if(s<=24.){
   travel=mix(2.,run,s/24.);
   pos=vec2(travel,0.);
 }else if(s<=80.){
   float t=(s-24.)/56.,a=endAngle*t;
   float flutes=.105*sin(localZ*2.17+a*2.+uTime)+.059*sin(4.57*localZ-a*3.);
   float taper=sin(PI*t);
   pos=center+normalArc(a)*(r+flutes*taper*taper);
   // Cubic distance with unit arc-length slope at both joins.
   travel=run+r*a+(face-r*endAngle)*smoothstep(0.,1.,t);
 }else if(s<=88.){
   float t=(s-80.)/8.;
   // Semicircle: matches the face tangent at entry and reverses it at exit.
   pos=center+tip*(r+lip)-lip*normalArc(endAngle-PI*t);
   travel=run+face+bend*t;
 }else if(s<=108.){
   float t=(s-88.)/20.;
   pos=center+normalArc(mix(endAngle,shoulder,t))*(r+2.*lip);
   travel=run+face+bend+back*t;
 }else if(s<=144.){
   float t=(s-108.)/36.;
   vec2 a=center+normalArc(shoulder)*(r+2.*lip);
   // Tangent at the shoulder; horizontal at the far foot.
   pos=bezier(a,a-r*vec2(cos(shoulder),sin(shoulder)),vec2(reach-r*1.67,0.),vec2(reach,0.),t);
   travel=run+face+bend+back+slope*t;
 }else{
   float t=(s-144.)/32.;
   float tail=14.*t+227.*t*t*t;
   pos=vec2(reach+tail,0.);
   travel=run+face+bend+back+slope+tail;
 }
 // Beyond the islands gradually unroll the whole section into open water.
 pos=mix(vec2(travel,0.),pos,extent);
 // In the open sea use world coordinates; avoid dragging patterns past the
 // islands as the arc length varies. The transition is on the back slope.
 travel=mix(travel,pos.x,smoothstep(108.,172.,s));
 pos.x*=side;
 float lift=pos.y;
 pos.y=lift*engTransform.w+engTransform.y*extent*smoothstep(0.,2.,lift);
 pos.y+=waterY(vec2(pos.x,z))*(1.-.76*smoothstep(.0,2.8,lift));
 float crest=exp(-.088*abs(s-84.))*smoothstep(24.,55.,s)
             *(1.-smoothstep(112.,144.,s))*strength;
 data=vec3(side*travel,lift,crest);
 return vec3(pos,z);
}
`,
 vertex:`
// Hiding a breaker removes the swell but keeps the ocean under it.
#define ENG_KEEP_HIDDEN(g) ((g)==1)
vec3 model(int g,int i,vec2 uv,out vec3 data){
 float u=uv.x,t=uv.y,f=float(i)+uSeed;
 vec2 a=circle(u); data=vec3(0);
 if(g==0){
   vec2 p=vec2(4.*u-2.,seaZ(t));
   data=vec3(p.x,0.,0.);
   return vec3(p.x,waterY(p),p.y);
 }
 if(g==1){
   vec3 p=breaker(i,seaZ(t),u*176.,data);
   // The deformation above already applied the part edit and kept the seam pinned.
   engTransform=vec4(0,0,0,1);
   return p;
 }
 if(g==2){
   float z=u*160.-80.;
   vec2 v=circle(t+.125)*1.414214;
   data=vec3(v.x,z,v.y);
   return vec3(path(z)+1.45*v.x,.28+v.y*.58+.14*sin(z*.25),z);
 }
 if(g==6){
   float unit=float(i/8);
   float offset=hash(unit)*44.+14.;
   vec2 base=vec2((i/2%2==0?1.:-1.)*offset,(i%2==0?-1.:1.)*(74.+36.*hash(unit+6.)));
   float r=(2.4+hash(f))*sqrt(max(0.,1.-t*t*t));
   vec2 p=base+a*r+circle(f*.56)*2.*t;
   return vec3(p.x,t*(6.+19.*hash(f+5.))-2.,p.y);
 }
 if(g==3){
   float d=sqrt(hash(f));
   vec2 p=10.*circle(2.4*f)*d+a*(3.2-2.*t)*(.77+.68*grain3(vec3(a,t*3.+f)));
   if(t>.95)p=10.*circle(2.4*f)*d;
   return vec3(p.x,-3.+t*(5.+(1.-d)*14.+hash(f+99.)*4.),p.y+float(2*(i%2)-1)*82.);
 }
 float z=hash(f+53.)*108.-54.+engTransform.z;
 vec3 p=breaker(i%2,z,84.,data);
 engTransform=vec4(0,0,0,1);
 float energy=data.z;
 if(g==5){
   // Foam hooks grow over the lip. Their axes follow a short spiral in section.
   float side=float(1-2*(i%2));
   float angle=t*(2.42+2.5*hash(f));
   vec2 dir=vec2(sin(angle),cos(angle));
   float scale=(.19+.44*hash(f+44.))*energy*uP[3]*(.78+.22*sin(uTime*2.+f));
   float radius=scale*(.045+.18*sin(PI*t)+.28*(1.-t));
   vec2 offset=dir*(scale*(1.-.36*t)+radius*a.x)-vec2(0.,scale);
   p+=vec3(offset.x*side,offset.y,a.y*radius);
   return p;
 }
 float dt=fract(hash(f)+uTime*.81);
 p.x+=float(1-2*(i%2))*dt*energy*(1.+hash(f+6.)*1.7);
 p.y+=dt*energy*(4.25*hash(f+3.)-7.2*dt);
 return p+vec3(a*sin(PI*t),cos(PI*t))*(.022+.079*hash(f+17.))*energy*uP[3]*sin(PI*dt);
}`,
 fragment:`
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float sh){
 vec3 white=vec3(1.33,1.37,1.04);
 vec3 c=g==5?mix(vec3(.34,.76,.98),white,smoothstep(-.65,.34,n.y+.19*sin(p.z*12.))):white;
 if(g<2){
   // Long striations follow the generating arc around the curl.
   float x=data.x;
   float drift=sqrt(2.+x*x);
   float shallow=1.-smoothstep(.08,3.15,data.y);
   float w=p.z+.37*sin(x*.46+uTime*.48)+.19*sin(x*.89-p.z*.27);
   float flow=brush(vec3(w*1.91,drift*.215-uTime*.48,3.9));
   float micro=grain3(vec3(w*9.,drift*1.2-uTime,6.));
   float ridge=flow+.056*cos(w*7.)+.14*(micro-.5);
   float light=.5+.5*dot(n,uSun);
   vec3 blue=vec3(.023,.23,.58), mint=vec3(.03,.87,.87);
   c=mix(blue,mint,smoothstep(.3,.66,ridge+.15*(light-.55)));
   c+=vec3(.0,.18,.23)*step(.57,flow);
   float edge=data.z;
   float froth=brush(p*1.93+uTime*.36);
   // Dark, grainy undertones and slender lines of reflected sky between folds.
   float filament=sin(w*23.+12.*flow+x*.62);
   c+=vec3(.11,.22,.21)*smoothstep(.86,.96,filament)*smoothstep(.32,.59,micro);
   c*=.77+.34*flow+.22*(light-.5);
   float foam=ridge+.47*edge+.91*edge*(froth-.51);
   if(shallow>0.){
     float lace=abs(grain3(vec3(p.x*.4+flow,p.z*.88,uTime*.22))-.53);
     vec2 curl=vec2(sin(p.z*.81),sin(p.x*1.22+uTime*.49));
     float chain=abs(grain3(vec3(p.xz*vec2(.67,1.52)+curl+1.26*froth,uTime*.36))-.46);
     foam+=shallow*(.23*exp(-24.*chain)+.22*exp(-32.*lace)+.23*exp(-5.*abs(abs(p.x-path(p.z))-1.5)));
   }
   float line=1.-smoothstep(.009,.024,abs(flow-.62));
   vec3 chalk=mix(vec3(.46,.85,1.13),white,smoothstep(.35,.56,froth+.18*light));
   c=mix(c,chalk,max(line*.71,smoothstep(.664,.724,foam)));
   c+=.19*step(.718,micro)*step(.66,foam);
   c*=.8+.25*sh;
 }else if(g==2){
   c=data.z>.99?vec3(1.24,.103,.057):vec3(.54,.04,.13);
   if(fract(data.y*.33)<.018 || abs(abs(data.x)-.94)<.012)c*=.43;
   // Thin brass reveals and joint studs in lacquered vermilion slabs.
   float seam=abs(fract(data.y*.33)-.5);
   if(abs(abs(data.x)-.90)<.008 || length(vec2(abs(data.x)-.86,(seam-.45)*2.1))<.024)c=vec3(1.41,.88,.41);
   c*=.79+.34*brush(p*vec3(2.,1.,7.));
   c+=white*.31*pow(max(dot(reflect(-v,n),uSun),0.),9.);
 }else if(g==3||g==6){
   float b=brush(p*2.);
   c=mix(vec3(.08,.26,.37),vec3(.79,.48,.38),step(.1,dot(n,uSun)));
   if(uv.y>b+.19)c=mix(vec3(.21,.55,.15),vec3(.89,1.06,.13),step(.36,b+.2*n.y));
 }
 return air(c,p,vec3(.5,.97,1.04),g==3?.003:.008);
}`
}

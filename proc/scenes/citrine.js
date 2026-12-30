import {ink,pigment,clouds,size} from './pigment.js'
export default {
 id:'citrine',name:'Citrine Mile',camera:[.25,1.62,-28,9,11,64],
 views:[[10,6,-4,-18,4,55],[-4,2,52,176,10,62]],sun:[-1.,1.14,-.46],shadow:73,
 params:[size('Vault height'),size('Road bend'),size('Hills')],
 groups:[[0,200,340,1],[1,90,16,23],[2,6,6,3450],[3,4,6,2300],[4,12,5,4200,1],[5,12,12,138,1],[6,2,2,29000,1],[7,7,6,1288],[8,5,3,3220,1]],
 staticGroups:[0,1,2,3,5,6,7,8],labels:['Vault'],parts:`int part(int g,int i){
 return g==1?1000+i:g==2?1000+i/150:g==3?1000+i/100:g==5?1000+i/6:g==7?1000+i/56:g==8?1000+i/140:0;}`,
 finish:ink,sky:clouds(),
 common:pigment+`
float vaultZ(int k){return float(k-7)*14.+1.7*sin(float(k)*2.21);}
float path(float z){return 4.*uP[1]*sin(.116*(z+28.));}
float ground(vec2 p){
 float off=abs(p.x-path(p.y));
 float rise=smoothstep(2.4,22.,off);
 return .34*sin(p.y*.14)+rise*uP[2]*(fbm(p*.056)*5.-1.+smoothstep(10.,44.,abs(p.x))*22.*fbm(p*.08));
}
vec3 arch(int k,float u){
 float z=vaultZ(k);
 vec2 a=circle(u*.5);
 // Superellipse loop with flattened crown, rooted in sloping ground.
 a/=pow(pow(abs(a.x),13.)+pow(abs(a.y),13.),1./13.);
 return vec3(a.x*19.,uP[0]*20.*a.y-1.,z);
}
`,
 vertex:`
vec3 model(int g,int i,vec2 uv,out vec3 data){
 float u=uv.x,t=uv.y,f=float(i)+uSeed;
 data=vec3(hash(f),0,0);
 if(g==0){
  vec2 p=vec2((u-.5)*154.,t*360.-120.);
  return vec3(p.x,ground(p),p.y);
 }
 if(g==1){
  vec3 p=arch(i,u),v=normalize(arch(i,u+.001)-p);
  vec2 a=circle(t);a/=max(abs(a.x),abs(a.y));
  return p+(vec3(v.y,-v.x,0)*a.x+vec3(0,0,a.y))*(1.72+.47*grain3(p*.46+a.x)+2.*exp(-.21*p.y));
 }
 if(g==2){
  vec3 p=arch(i/150,hash(f+5.));
  vec2 a=circle(u)*sin(t*PI);
  return p+vec3(a.x,cos(t*PI)*1.2,a.y-.81)*(.46+hash(f)*1.66);
 }
 if(g==3){
  vec3 p=arch(i/100,.18+.64*hash(f));
  vec2 a=circle(u)*(.014+.21*t)*(.66+.66*hash(f+t));
  return p+vec3(a.x+.11*sin(t*12.+f),(t-1.)*(2.+pow(hash(f+9.),2.)*6.),a.y-1.7);
 }
 if(g==5){
  float z=vaultZ(i/6)+float(i%3-1)*.73;
  float s=i%6<3?1.:-1.;
  float h=(5.+12.*hash(float(i/3)))*uP[0];
  vec2 r=circle(u);
  return vec3(s*(19.-6.*t)+r.x*.2+.1*cos(t*21.+f),h*(1.-t*t)-.7,z+r.y*(.09+.54*hash(f)));
 }
 // Scree, blue-green shrubs and wind-bent grass anchor the falls.
 if(g==7||g==8){
   int k=g==7?i/56:i/140;
   float x=float(i%2*2-1)*(10.+hash(f+17.)*10.);
   float z=vaultZ(k)+(hash(f+15.)-.5)*11.;
   vec2 o=circle(u)*sin(PI*t);
   float r=g==7?.29+1.6*hash(f):.15+.42*hash(f);
   return vec3(x,ground(vec2(x,z)),z)+vec3(o.x,.17+cos(PI*t),o.y)*r;
 }
 if(g==6){
   float k=float(i/7)+uSeed,z=hash(k+6.)*108.-48.;
   float x=path(z)+(hash(k)>.5?1.:-1.)*(2.16+7.*pow(hash(k+11.),2.8));
   float h=.19+.21*hash(f);
   vec2 o=rot(f*2.4)*vec2(.27*t*t+.048,.071*(u-.5)*(1.-t));
   return vec3(x+o.x,ground(vec2(x,z))-.065+h*t,z+o.y);
 }
 float z=116.*hash(f+13.)-50.;
 float x=path(z)+(2.25+7.*pow(hash(f+17.),2.))*(hash(f)>.5?1.:-1.);
 float lobe=cos(u*TAU*4.);
 float rad=t>.99?0.:t>.7?.072+.015*lobe:t>.5?.025:.006;
 vec2 a=circle(u)*rad*(.55+hash(f+4.));
 float rise=t>.99?.80:t>.7?.91+.043*lobe+.087*sin(TAU*u+f):t>.5?.72:t*1.67;
 return vec3(x+a.x+t*t*.08*sin(z+uTime*2.),ground(vec2(x,z))-.06+rise*(.26+.32*hash(f+6.)),z+a.y);
}`,
 fragment:`
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float sh){
 float grit=brush(p*vec3(2.,4.,2.));
 float fleck=grain3(p*vec3(17.,10.,26.));
 grit+=.31*(fleck-.5);
 if((g==2||g==3||g==7)&&fleck<.246)discard;
 float lit=dot(n,uSun)+.95*(grit-.5);
 vec3 c=mix(vec3(.045,.24,.34),vec3(.04,.46,.36),smoothstep(.39,.54,grit));
 vec3 grass=mix(vec3(.33,.7,.085),vec3(.83,1.1,.08),smoothstep(.37,.47,lit));
 grass=mix(grass,vec3(1.27,1.21,.22),smoothstep(.78,.83,lit));
 c=mix(c,grass,sh*smoothstep(.04,.12,lit));
 if(g==6)c=mix(vec3(.047,.23,.19),c+.26*sh,uv.y);
 if(g==1){
   float crack=grain3(p*vec3(4.,.17,2.5));
   c*=.71+.53*crack;
 }
 if(g==8)c=mix(vec3(.17,.29,.36),vec3(.65,.88,.48),sh*step(.0,lit));
 float x=abs(p.x-path(p.z));
 if(g==0 && x<2.18){
   c=vec3(.49,.57,.67)+sh*vec3(.88,.67,.34)+.1*(grit-.5);
   if(x>2.09+.094*fleck)c*=.48;
   c*=.9+.16*fleck;
 }
 if(g==4&&uv.y>.55){
   c=mix(vec3(.79,.025,.14),vec3(1.5,.3,.085),.3*sh+.7*max(n.y,0.));
   if(data.x>.81)c=mix(vec3(1.12,.65,.24),vec3(1.55,1.21,.7),uv.y);
   if(uv.y>.959)c=vec3(.22,.061,.14);
   if(uv.y>.981)c=vec3(1.6,.95,.11);
 }
 if(g==5){
   float flow=grain3(vec3(p.z*26.,p.y*.7+uTime*3.,2.));
   c=mix(vec3(.18,.66,.86),vec3(1.,1.23,1.28),smoothstep(.39,.64,flow+.12*sh+.13*sin(uv.x*28.)));
 }
 c=mix(c,vec3(.64,1.,1.15),.62*exp(-.28*abs(p.y)-.25*abs(abs(p.x)-15.)));
 // Integrate periodic shafts over the viewing ray using a sine antiderivative.
 vec3 across=vec3(uSun.y,-uSun.x,0.);
 float a=.52*dot(uEye,across),b=.52*dot(p,across);
 float average=abs(b-a)<.005?cos(b):(sin(b)-sin(a))/(b-a);
 c=air(c*(.75+.5*grit),p,vec3(.39,.93,1.14),.008);
 return c+vec3(.92,.85,.52)*pow(max(0.,average),3.)
       *min(.17,length(p-uEye)*.004)*uFog;
}`
}

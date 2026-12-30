import sea from './undertow.js'
import keep from './vesper.js'
import {pigment} from './pigment.js'
// Use the first of the eight islands in Apricot Heights. Offset its group
// numbers by 20 and pick the island, castle and waterfalls as a single part.
const added=[3,4,6,8,10]
export default {
 ...sea,id:'lagoon',name:'Lagoon',sun:[-.73,.94,-.52],fog:.79,bloom:.24,
 camera:[-13,4,-39,12,13,55],
 views:[[12,24,-26,9,5,60],[51,45,-15,-28,-13,70]],
 labels:['Arcade','Palace','Castle'],
 parts:`int part(int g,int i){
   if(g>=20)return 3000;
   return g==0?0:g==7?2000+i/23:1000+i%43;
 }`,
 params:[['Castle height',.55,1.5,1,.01],...sea.params.slice(1),sea.params[0]],
 groups:[[31,8,20,42,1],...sea.groups.filter(([g])=>![11,12].includes(g)),
     ...keep.groups.filter(([g])=>added.includes(g)).map(([g,w,h,n,flags])=>[20+g,w,h,n/8,flags])],
 staticGroups:[...sea.staticGroups.filter(g=>g!==11&&g!==12),23,24,26,30,31],
 common:sea.common.replace(/vec3 locate[^]*?\n}/,`vec3 locate(vec3 p,int k){
   p.y*=uP[4];
   if(k<27){
     int row=k/9;
     p.y*=row==0?.86:row==1?.69:.91;
     return p+vec3(16.*float(k%9-4),0.,row==0?-43.:row==1?25.:76.);
   }
   p.y*=.88;
   return p.zyx+vec3(k%2==0?56.:-24.,0.,16.*float((k-27)/2)-47.);
 }`)+keep.common.slice(pigment.length),
 vertex:sea.vertex.replace('vec3 model(', 'vec3 port(')
  +keep.vertex.replace('vec3 model(', 'vec3 castle(')+`
 vec3 model(int g,int i,vec2 uv,out vec3 data){
   if(g==31){
     float k=float(i/6),t=uv.y,f=float(i);
     vec2 dir=circle(.59+k*.052),across=dir.yx*vec2(-1,1);
     vec2 o=circle(uv.x);
     vec2 p=dir*((14.+t*7.)+.18*o.x)*vec2(1.26,1.)+across*((hash(f)-.5)*2.8+(.11+.29*hash(f+5.))*o.y);
     data=vec3(0);
     return vec3(24.+p.x,12.5-14.*t*t,48.+p.y);
   }
   if(g<20){
     vec3 p=port(g,i,uv,data);
     if(g==7){p.xz*=1.25;p.y*=.67;}
     return p;
   }
   vec3 p=castle(g-20,i*8,uv,data)-island(0);
   return vec3(24.,12.,48.)+p*vec3(1.26,1.14,1.);
 }`,
 fragment:sea.fragment.replace('vec3 shade(', 'vec3 salt(')+
 keep.fragment.replace('vec3 shade(', 'vec3 apricot(')+`
 vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float sh){
  if(g==31){
    float b=grain3(vec3(uv.x*16.,uv.y*12.-uTime*4.,float(i)))+.13*sh;
    return air(mix(vec3(.18,.64,.88),vec3(1.1,1.26,1.34),smoothstep(.39,.67,b)),p,vec3(.51,.84,1.21),.005);
  }
  if(g==23){float b=brush(p*vec3(2.,.18,2.));return air(mix(vec3(.16,.21,.41),vec3(.97,.61,.47),sh*step(.11,dot(n,uSun)))*(.64+.72*b),p,vec3(.62,.84,1.14),.009);}
  if(g>=20)return apricot(g-20,i*8,uv,data,p,n,v,sh);
  return salt(g,i,uv,data,p,n,v,sh);
 }`
}

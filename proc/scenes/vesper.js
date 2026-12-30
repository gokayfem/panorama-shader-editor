import {ink,pigment,clouds,size} from './pigment.js'
export default {
 id:'vesper',name:'Apricot Heights',camera:[-.8,4.15,-38,4,10,61],
 views:[[-31,10,-6,46,6,58],[39,36,59,-142,-28,58]],sun:[-.32,.147,1],shadow:72,
 params:[size('Citadel height'),size('Road bend'),size('Steeples')],
 groups:[[0,400,4,4],[1,400,4,16],[2,4,1,1200],[3,16,12,480],[4,12,18,424],[5,6,1,120],[6,8,6,1480],[7,24,6,232],[8,24,6,136,1],[9,20,14,340,1],[10,32,8,32]],
 staticGroups:[0,1,2,3,4,5,6,7,9,10],labels:['Viaduct','Castle'],
 parts:`int part(int g,int i){
 if(g==9)return 0;
 if(g==3||g==4||g==6||g==8||g==10)return 2000+i%8;
 return 1000+i%4;
 }`,
 finish:ink,sky:clouds(true),
 common:pigment+`
vec3 track(int k,float z,float side,float lift){
 if(k==0)return vec3(6.*uP[1]*sin(.095*(z+38.))+side,2.+lift+.52*sin(.08*(z+38.)),z);
 float a=float(k);
 return vec3(z,lift-9.-6.*a+8.*cos(z*.032+a),32.*sin(z*.037+a)+side+31.*(a-2.));
}
vec3 island(int k){
 if(k==0)return vec3(31.,1.,29.);
 if(k==1)return vec3(-59.,-23.,51.);
 vec2 a=circle(float(k-2)/6.+.061)*105.;
 return vec3(a.x,1.-43.*hash(float(k)),a.y);
}
`,
 vertex:`
vec3 model(int g,int i,vec2 uv,out vec3 data){
 float u=uv.x,t=uv.y,z=u*300.-150.,f=float(i)+uSeed;
 int k=i%4;
 data=vec3(0);
 if(g<2){
  vec2 q=circle(.125+t)*1.414214;
  if(g==0){
   data=vec3(q.x*3.,z,q.y);
   return track(k,z,data.x,q.y*.56-.56);
  }
  return track(k,z,(i/4%2==0?2.83:-2.83)+.063*q.x,.38+.38*float(i/8)+.072*q.y);
 }
 vec2 a=circle(u);
 if(g==2)return track(k,float(i/8)*2.-150.+a.y*.067,(i/4%2==0?2.86:-2.86)+a.x*.08,t*.89-.09);
 if(g==5)return track(k,float(i/4)*10.-145.+a.y*1.1,a.x*1.7,-.9-t*73.);
 vec3 p=island(i%8);
 vec2 radial=circle(f*.618);
 float d=i<8?0.:sqrt(hash(f+23.));
 // A high arcade links each pair of bridge piers.
 if(g==7){
   float along=float(i/8)*10.-140.+(u-.5)*10.;
   float base=-7.+5.36*sqrt(max(0.,1.-pow(abs(2.*u-1.),2.)));
   vec2 q=circle(t);
   return track(k,along,1.37*float(i/4%2*2-1)+.51*q.x,mix(-.93,base,.5+.5*q.y));
 }
 if(g==9){
   // Lower sea of cloud domes gives depth from above the viaduct.
   vec2 center=circle(.619*f)*sqrt(hash(f+4.))*184.;
   vec3 puff=vec3(a.x*sin(PI*t),cos(PI*t),a.y*sin(PI*t));
   float grit=grain3(3.*puff+vec3(f,0.,0.));
   data=puff;
   return vec3(center.x,-43.-14.*hash(f+9.),center.y)+puff*vec3(26.,18.,22.)*(.72+.45*grit+.35*d);
 }
 bool mainKeep=i%8==0;
 float scale=mainKeep?1.53:.64+.33*hash(float(i%8));
 if(g==10){
   // Twin flying bridges link the isolated western needle to the keep.
   vec2 ring=circle(t);
   float deck=13.+float(i/16)*6.;
   float y=deck-mix(.0,7.-5.8*sin(PI*u),.5+.5*ring.x);
   return p+vec3((-13.+u*13.)*scale,y*uP[0],-2.+.46*ring.y+float(i/8%2)*1.4);
 }
 if(g==6){
  vec2 r=radial*(10.+3.4*d)*scale+a*sin(PI*t)*(1.+hash(f))*(.63+.74*grain3(vec3(a,t)*5.+f));
  return p+vec3(r.x,-3.+hash(f+33.)*6.+2.4*cos(PI*t),r.y);
 }
 if(g==3){
  vec2 r=radial*d*13.+a*(i<8?12.:1.+hash(f+53.)*3.)*(.82+.38*grain3(vec3(a*3.,t*6.+f)));
  r*=t<.08?0.:scale*pow(1.-t,.54);
  return p+vec3(r.x,2.-(30.+hash(f)*18.)*t,r.y);
 }
 int unit=i/8;
 // Reserve negative space on the western side for the two bridge windows.
 vec2 site=radial*d*11.;
 site.x=site.x*.74+2.45;
 float r=.56+1.33*hash(f+18.);
 float h=6.+(1.-d)*24.+9.*hash(f);
 if(unit==0){site=vec2(1.,1.);r=3.7;h=31.;}
 if(unit==1){site=vec2(-13.,-1.);r=2.2;h=24.;}
 if(unit==2){site=vec2(-12.,.8);r=1.32;h=19.;}
 if(unit==3){site=vec2(6.,-5.);r=2.8;h=24.;}
 if(unit==4){site=vec2(2.,-8.);r=2.9;h=13.;}
 if(unit==5){site=vec2(0.,-5.);r=2.35;h=22.;}
 if(unit==6){site=vec2(-10.,-6.);r=2.;h=4.;}
 if(unit==7){site=vec2(-9.,6.);r=1.8;h=7.;}
 h*=uP[0];
 site*=scale;
 bool hall=unit==4||unit==5;
 float steep=hall?.52:unit==0?.92:.55+.63*hash(f+42.);
 if(g==8){
   float dy=(t-.5)*(.82-.4*u)+.23*sin(8.*u-uTime*2.4+f)*u;
   return p+vec3(site.x+u*2.3,h+5.79*r*steep*uP[2]+dy,site.y+.4*sin(10.*u-uTime*3.)*u);
 }
 // Cornice, gallery, flared slate roof and its copper needle.
 float profile[19]=float[19](1.26,1.,1.13,1.13,1.,1.,1.22,1.22,1.,1.,1.35,1.35,.91,.19,.07,.16,.06,.04,0.);
 float level[19]=float[19](-8.,.38*h,.38*h,.38*h+.22,.38*h+.22,.77*h,.77*h+.22,.77*h+.48,.77*h+.48,h,h,h+.32,h+r,h+3.9*r,h+4.8*r,h+5.*r,h+5.16*r,h+5.45*r,h+6.4*r);
 int j=int(t*18.+.5);
 if(hall){
   a/=max(abs(a.x),abs(a.y));
   a.x*=unit==4?2.42:1.55;
   if(j==13)profile[j]=.53;
 }
 vec2 x=site+a*profile[j]*r;
 data=vec3(float(j),level[j],r);
 return p+vec3(x.x,h+min(level[j]-h,0.)+max(level[j]-h,0.)*uP[2]*steep,x.y);
}`,
 fragment:`
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float sh){
 float b=brush(p*vec3(4.,1.,4.));
 float l=dot(n,uSun)+.32*(b-.5);
 float lit=sh*smoothstep(.04,.095,l);
 vec3 gold=vec3(1.8,.78,.16);
 vec3 c=mix(vec3(.095,.095,.26),vec3(.89,.35,.23),lit);
 if(g==7||g==5)c=mix(vec3(.36,.046,.18),vec3(.98,.24,.115),lit);
 if(g==9){
   float lighting=dot(normalize(data),uSun)*.42+.68*data.y+.72*(brush(p*.36)-.51);
   vec3 puff=mix(vec3(.62,.34,.66),vec3(1.46,.68,.49),smoothstep(.41,.56,lighting));
   puff=mix(puff,vec3(1.69,1.19,.75),smoothstep(.73,.82,lighting));
   return air(puff,p,vec3(1.34,.84,.71),.0045);
 }
 if(g==8){
   if(uv.x>1.-.26*(1.-abs(uv.y*2.-1.)))discard;
   c=vec3(1.22,.04,.095)*(.65+.63*abs(l));
 }
 if(g==10)c=mix(vec3(.62,.42,.54),vec3(1.21,.84,.58),.5+.45*n.x);
 if(g==4){
  float j=data.x;
  float facing=smoothstep(-.14,.12,dot(n,normalize(vec3(-1.,.5,-.32)))+.21*(b-.5));
  c=mix(vec3(.51,.38,.61),vec3(1.41,1.06,.68),max(lit,facing*.79));
  if(j>10.)c=mix(vec3(.06,.23,.38),vec3(.06,.83,.78),max(lit,facing*.79));
  if(j>14.||abs(j-10.5)<.5||abs(j-6.5)<.5)c=gold*(.57+.46*lit);
  float around=(i/8==4||i/8==5)?36.:12.;
  vec2 q=vec2(uv.x*around,data.y*.33);
  vec2 s=abs(fract(q)-.5);
  if(j<9.){
    float frame=max(s.x-.204,s.y-.35+.99*s.x*s.x);
    if(frame<.028)c*=.64;
    if(frame<.0)c=gold*.81;
    if(frame<-.025&&s.x>.013){
      float pane=hash(dot(floor(q),vec2(73.,9.))+float(i));
      c=pane>.81?gold:vec3(.059,.095,.24)+vec3(.24,.39,.31)*fract(q.y);
      if(abs(fract(q.y)-.63)<.013)c=gold;
    }
    if(s.y>.45)c*=.83;
  }
  if(j>10.9&&j<14.){
    vec2 tile=vec2(uv.x*144.,p.y*3.);
    tile.x+=.5*floor(tile.y);
    c*=.83+.32*engHash(floor(tile));
    if(s.x>.476)c=gold*.77;
  }
  if(s.x>.44)c*=.66;
 }
 if(g==6){
   float petals=grain3(p*7.);
   vec3 high=hash(float(i))>.46?vec3(1.41,.33,.62):vec3(.56,.83,.12);
   c=mix(vec3(.1,.22,.29),high,smoothstep(.29,.56,b+.3*n.y+.18*(petals-.5)));
   c+=.35*step(.68,petals);
 }
 if(g==1||g==2)c=mix(vec3(.51,.035,.124),vec3(1.36,.17,.059),lit);
 if(g==0&&data.z>.999){
  float w=abs(data.x);
  c=vec3(.99,.64,.46);
  if(abs(w-2.55)<.049 || (w<.055&&fract(data.y*.22)<.55))c=vec3(1.25,.89,.67);
  float seam=abs(fract(data.y*.39)-.5);
  if(seam>.494 || abs(w-2.38)<.022)c*=.56;
  if(w>2.62)c*=.47;
  c*=.69+.37*sh;
 }
 if(g==2&&uv.y>.84)c=gold;
 if(g==1&&abs(n.y)>.9)c+=vec3(.41,.19,.06);
 float spec=pow(max(dot(reflect(-v,n),uSun),0.),g==0?32.:12.);
 c+=gold*spec*sh*(.24+2.*b*b);
 return air(c*(.82+.36*b),p,mix(vec3(.74,.56,.83),vec3(1.4,.82,.59),smoothstep(0.,38.,-p.y)),.0044+.001*max(-p.y,0.));
}`
}

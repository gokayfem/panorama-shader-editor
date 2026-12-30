import {pigment,ink,clouds,size,lagoon} from './pigment.js'

export default {
 id:'undertow',name:'Salt Basilica',
 camera:[-1.35,1.83,-21,6,19,73],views:[[3,5,19,162,16,70],[5,27,28,-8,7,64]],
 sun:[-.82,1.,-.46],shadow:72,water:true,sky:clouds(),finish:ink,
 params:[size('Arcade height'),size('Flower trails'),size('Steeples'),size('Surf')],
 // 27 transverse bays and 16 longitudinal bays. Attach all trim to its bay.
 groups:[[0,1,1,1,3],[1,8,12,43*14],[2,64,8,43*8],[3,4,2,43*4],
         [4,32,5,43*10],[5,16,6,43*12],[6,7,7,43*84],[7,12,12,460],[8,8,12,43*4],
         [9,24,10,86],[10,64,6,86,3],[11,80,8,36],[12,12,12,16],
         [13,2,8,43*200,1]],
 staticGroups:[0,1,2,3,4,5,6,7,8,9,11,12,13],labels:['Arcade','Palace','Rose façade'],
 parts:`int part(int g,int i){return g==0?0:g==11||g==12?3000:g==7?2000+i/23:1000+i%43;}`,
 common:pigment+`
vec3 locate(vec3 p,int k){
 p.y*=uP[0];
 if(k<27)return p+vec3(16.*float(k%9-4),0.,48.*float(k/9-1));
 return p.zyx+vec3(k%2==0?24.:-24.,0.,16.*float((k-27)/2)-56.);
}
// Two circular segments meet at a pointed crown.
vec2 ogive(float u){
 float a=(1.-abs(2.*u-1.))*1.265;
 return vec2(sign(u-.5)*(cos(a)-.301)/.699,sin(a)*1.31);
}
`,
 vertex:`
vec3 model(int g,int i,vec2 uv,out vec3 data){
 float u=uv.x,t=uv.y,f=float(i)+uSeed;
 int k=i%43,j=i/43;
 float side=float(2*(j%2)-1);
 vec2 a=circle(u),r=circle(t);
 data=vec3(0);
 if(g==0)return vec3(370.*(u-.5),0,370.*(t-.5));
 vec3 p;
 int h=int(t*12.+.5);
 if(g==13){
   // Independent fronds give the trailing flowers an irregular, pierced silhouette.
   float clump=floor(float(j)/10.)+float(k*41)+uSeed;
   float stem=12.*(hash(clump+7.)-.5);
   float leaf=sin(PI*t)*(.058+.115*hash(f));
   float spread=sin(f*2.4);
   p=vec3(stem+t*spread*1.8+leaf*(2.*u-1.),
          18.91+1.87*sin(t*PI)-uP[1]*t*(.47+hash(f+6.)*3.47)-leaf*abs(u-.5),
          side*(1.53+t*(.4+abs(cos(f))*1.12)));
 }else if(g==11){
   // Flying rose: raised stone tracery on both faces of a pane of stained glass.
   vec2 center=vec2(0,32);
   float depth=float(i%2*2-1);
   int ring=i/2;
   float radius=ring<2?13.-float(ring)*.92:ring==2?3.22:ring==3?8.85:2.14;
   float bead=ring==0?.86:ring==1?.33:.21;
   if(ring>=4)center+=circle(float(ring-4)/13.)*9.75;
   vec2 q=center+a*(radius+bead*r.x);
   if(i>=34)q=vec2(0,32)+a*12.72*t;
   return vec3(q,63.+depth*(i>=34?.12:.62+bead*r.y));
 }else if(g==9){
   float steps=floor(t*5.+.1);
   float radius=3.12-.235*steps;
   if(t>.995)radius=0.;
   p=vec3(7.46*side+a.x*radius*.63,ceil(t*5.-.01)*.14-.13,a.y*radius);
 }else if(g==10){
   float wave=sin(3.*uTime+5.*a.x+float(k));
   float splash=pow(1.-t,3.)*(.34+.32*wave)*(.3+1.6*grain3(vec3(a*10.,uTime)));
   float radius=2.83+t*(1.89+.59*wave);
   p=vec3(side*7.46+a.x*radius*.67,splash+.013,a.y*radius);
 }else if(g==1){
   // Bundle six colonnettes around each main pier.
   float ys[13]=float[13](-2.,.45,.72,.87,1.04,1.15,6.4,6.64,6.8,7.,7.19,7.26,7.28);
   float rs[13]=float[13](1.65,1.65,1.18,1.18,1.31,1.,1.,1.48,1.48,1.2,1.59,1.59,0.);
   vec2 o=j<2?vec2(0):circle(float(j/2)/6.)*vec2(.73,1.21);
   o+=rs[h]*a*(j<2?vec2(.98,1.3):vec2(.29));
   p=vec3(side*7.19+o.x,ys[h],o.y);
 }else if(g==2){
   // Nested archivolts, gold bead mouldings and a load-bearing core.
   vec2 b=ogive(u);
   vec2 norm=normalize(vec2(b.x+.4*sign(b.x),b.y));
   float off=j<2?0.:j<4?-.62:j<6?.58:-.29;
   float rad=j<2?.85:j<6?.19:.095;
   p=vec3(b*7.2+norm*(off+rad*r.x)+vec2(0.,7.),
          side*(j<2?.57:1.29)+r.y*(j<2?.93:rad));
 }else if(g==3){
   vec2 corner=1.414214*circle(.125+u);
   float y=j==0?17.25:j==1?17.94:j==2?20.02:18.25;
   p=vec3(16.*(t-.5),y+corner.x*(j==0?.63:.15),corner.y*(j==0?1.45:1.68));
 }else if(g==4){
   // Small four-lobed roses fill the triangular spandrels.
   int ring=j/2;
   vec2 o=ring==4?vec2(0):circle(float(ring)*.25)*.56;
   vec2 b=vec2(side*5.69,14.87)+o+a*((ring==4?1.63:.85)+r.x*.126);
   p=vec3(b,r.y*.29);
 }else if(g==5){
   vec2 b=ogive(u);
   b.y*=2.;
   p=vec3(b*(.66+.095*r.x)+vec2((float(j)-5.5)*1.33333,18.26),r.y*.29);
 }else if(g==6){
   float len=(.65+pow(hash(f+9.),4.)*4.0)*uP[1];
   float width=sin(PI*t)*(.22+.71*hash(f+5.))*(.25+t)*(1.+.3*cos(16.*t+f));
   vec2 o=a*width*(.71+.6*grain3(vec3(a*3.,t*6.+f)));
   p=vec3((hash(f+2.)-.5)*14.+o.x+.23*sin(9.*t+f),18.8+hash(f)-len*(1.-t)*2.,side*1.58+o.y);
 }else{
   float ys[13]=float[13](-.05,.05,.09,.58,.59,.61,.77,.78,.80,.81,.97,1.,1.05);
   float rs[13]=float[13](1.4,1.4,1.,1.,1.16,.95,.95,1.2,1.2,.93,.07,.12,0.);
   data.x=float(h);
   if(g==12){
     float s=float(i%2*2-1);
     float y=i<2?60.:44.-float(i)*.85;
     vec2 xy=(i<2?vec2(0):3.7*circle(float(i/2)/7.))+a*rs[h]*(i<2?4.:1.2);
     return vec3(s*15.4+xy.x,ys[h]*y,63.+xy.y);
   }
   if(g==7){
     int q=i/23;
     float d=i%23==0?0.:sqrt(hash(f));
     vec2 o=circle(float(q)/20.)*(95.+23.*hash(float(q)))+circle(.62*f)*14.*d;
     vec2 x=o+a*rs[h]*(2.+(1.-d)*4.);
     return vec3(x.x,ys[h]*uP[2]*(13.+34.*(1.-d)+24.*hash(f+16.)),x.y);
   }
   vec2 o=a*rs[h]*.58;
   p=vec3(side*7.49+o.x,6.+ys[h]*(17.+6.*hash(float(k))),float(j-1-j%2)*1.5+o.y);
 }
 data.y=p.y;
 return locate(p,k);
}`,
 fragment:lagoon+`
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float sh){
 int j=i/43;
 float b=brush(p*2.4);
 float l=dot(n,uSun);
 float light=sh*smoothstep(-.06,.056,l+.25*(b-.5));
 vec3 cool=mix(vec3(.42,.33,.54),vec3(.34,.64,.81),.52-.4*n.y);
 vec3 c=mix(cool,vec3(1.27,1.07,.84)*(.79+.26*l),light);
 vec3 gold=mix(vec3(.51,.27,.16),vec3(1.73,.99,.21),light);
 if(g==0)c=lagoon(p,v,.24+.67*sh,.52*uP[3]);
 if(g==13){
   float rib=fract(uv.y*22.+abs(uv.x-.5)*2.);
   if(rib<.21 && abs(uv.x-.5)>.13)discard;
   c=mix(vec3(.02,.28,.31),vec3(.61,.78,.085),(.12+light*.83)*(.48+.52*rib));
 }
 if(g==9)c*=.78+.25*abs(n.y);
 if(g==10){
   float density=brush(p*3.17+vec3(0,uTime*1.8,0));
   if(density<.24+.47*uv.y)discard;
   c=mix(vec3(.29,.88,.99),vec3(1.45),smoothstep(.29,.57,density));
 }
 if(g==11){
   if(i<34){
     if(i>=2)c=mix(c,gold,.73);
   }else{
     float angle=fract(uv.x*13.+.5)-.5;
     float radius=uv.y, across=abs(angle)*radius*.49;
     vec2 petal=vec2(across,(radius-.48)*.39);
     float petalEdge=length(petal)-.081;
     float pane=grain3(vec3(floor(radius*33.),floor(abs(angle)*21.),3.));
     c=mix(vec3(.017,.14,.51),vec3(.09,.9,1.17),pane);
     if(petalEdge<0.||abs(radius-.76)<.1)c=mix(vec3(.7,.027,.35),vec3(1.74,.65,.12),pane);
     if(abs(petalEdge)<.009||across<.009||radius<.085)c=gold;
     c*=.75+.46*step(.19,fract(pane*4.));
   }
 }
 if(g==1){
   if(abs(data.y-6.71)<.055||abs(data.y-.84)<.045)c=gold;
   c*=.9+.1*cos(uv.x*TAU*16.);
   c+=vec3(.03,.31,.32)*exp(-.42*p.y)*(.5+.5*sin(b*21.+uTime*1.4));
 }
 if(g==2){
   c*=1.-.25*step(.961,fract(uv.x*56.));
   if(j>=6)c=gold;
 }
 if(g==3&&j==1)c=gold;
 if(g==6){
   float petals=grain3(p*15.);
   if(petals<.28)discard;
   vec3 bloom=hash(float(i/43/8+i%43))>.74?vec3(1.7,.54,.061):vec3(1.43,.066,.57);
   c=mix(vec3(.08,.39,.25),bloom,smoothstep(.32,.51,b+.25*(petals-.48)));
   c*=(.67+.57*light)*(.57+.87*petals);
   c+=.38*step(.71,petals);
 }
 if(g==7||g==8||g==12){
   float h=data.x;
   if(h>=9.)c=mix(c,gold,.76);
   if(abs(h-3.55)<.45 || abs(h-7.5)<.49 || h>10.)c=gold;
   vec2 q=fract(vec2(uv.x*(g==8?8.:12.),p.y*(g==8?.49:.174)));
   vec2 win=abs(q-.5);
   if(h>2.&&h<7.){
     float outline=max(win.x-.263,abs(q.y-.45)-.382+.53*win.x*q.y);
     if(outline<.03)c*=.62;
     if(outline<0.)c=gold*.82;
     if(outline<-.03 && win.x>.014 && abs(q.y-.59)>.012)
       c=mix(vec3(.04,.11,.33),vec3(.08,.59,.72),q.y);
     if(win.x>.425)c*=.69;
     if(q.y<.06)c=mix(gold,c,.66);
   }
 }
 if(g==1||g==8||g==7||g==12){
   float course=p.y*2.9;
   float groove=step(.974,fract(course))+step(.973,fract(uv.x*20.+.5*floor(course)));
   c*=1.-.18*groove;
 }
 if(g!=0)c*=.79+.42*b;
 return air(c,p,vec3(.76,.79,1.05),g==11||g==12?.0036:.0051);
}`
}

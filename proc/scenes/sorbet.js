import {pigment,ink,clouds,size,lagoon} from './pigment.js'

export default {
 id:'sorbet', name:'Sorbet Canyon', camera:[1.4,2.8,-31,-4,13,66],
 views:[[7,15,16,-150,-12,69],[-4,5,45,186,10,70]],
 sun:[.68,.93,-.51],shadow:68,water:true,finish:ink,sky:clouds(),
 params:[size('Arch height'),size('Strata'),size('Cliff height'),size('Palms')],
 groups:[[0,1,1,1,3],[1,64,400,2],[2,42,36,122],[3,144,64,6],[4,4,3,224],[5,8,8,60],[6,2,14,780],[7,7,5,1000],[8,112,6,4],[9,8,10,68],[10,2,4,4200,1]],
 staticGroups:[0,1,2,3,4,5,6,7,8,9,10],labels:['Arch','Bluff','Stair','Palm','Bank'],
 parts:`int part(int g,int i){
 if(g==1)return 5000+i;
 if(g==2)return 2000+i;
 if(g==3)return 1000+i;
 if(g==8||g==9)return 3000+(g==8?i/2:i/34);
 if(g==4)return 3000+i/112;
 if(g==5||g==6)return 4000+(g==5?i:i/13);
 return 0;}`,
 common:pigment+`
float river(float z){return 3.7*sin(z*.124+3.)+sin(z*.31);}
float shore(float z,float side){return river(z)+side*(5.4+1.25*sin(.14*z));}
vec3 stair(float j,int k){
 return vec3(8.+.12*j+2.*sin(j*.057),.61+.148*j,-19.+.31*j+float(k)*83.);
}
vec3 loopCurve(float a){
 return vec3(-14.+10.8*cos(a)+3.4*sin(a)+.88*sin(2.*a),16.5*sin(a)-2.,-5.-4.*cos(a)-3.4*sin(2.*a));
}
`,
 vertex:`
vec3 model(int g,int i,vec2 uv,out vec3 data){
 float u=uv.x,t=uv.y,f=float(i)+uSeed,side=float(2*(i%2)-1);
 vec2 a=circle(u);data=vec3(0);
 if(g==0)return vec3(300.*(u-.5),0,330.*(t-.5));
 if(g==1){
   float z=328.*(t-.5),w=u*88.-1.;
   float x=shore(z,side)+side*w;
   float y=min(1.,w*.46)+smoothstep(3.,29.,w)*uP[2]*(4.+27.*fbm(vec2(x,z)*.075));
   return vec3(x,y,z);
 }
 if(g==2||g==7){
   float z=g==7?213.*(hash(f)-.5):float(i/2-30)*5.2;
   float x=shore(z,side)+side*(g==7?hash(f+3.)*4.:18.+10.*hash(f)+6.*exp(-.017*z*z));
   float h=uP[2]*(13.+29.*hash(f+9.));
   float r=pow(max(0.,1.-t*t*t),.41)*(7.-1.93*cos(t*7.+f)+3.*grain3(vec3(a*3.,t*3.+f))+.84*cos(u*TAU*9.+t*4.4));
   vec2 d=r*a+vec2(side*3.*sin(t*5.),2.*cos(t*8.+f));
   if(g==7){
     if(x>0.&&abs(x-stair((z+19.)/.31,0).x)<1.8)x+=2.3;
     float size=.22+pow(hash(f+12.),3.);
     return vec3(x+d.x*.094*size,min(1.,abs(x-shore(z,side))*.46)-.22+1.3*size*t,z+d.y*.11*size);
   }
   return vec3(x+d.x,h*t-2.,z+d.y*.66);
 }
 if(g==3){
   float theta=PI*u;
   vec3 v=loopCurve(theta),dir=normalize(loopCurve(theta+.001)-v);
   vec3 b=normalize(cross(dir,vec3(0,0,1)));
   vec2 ring=circle(t);
   float r=(3.53+.89*cos(theta*3.2)+.64*sin(t*6.*TAU+theta*1.9)+.17*cos(t*16.*TAU+theta))*(.87+.26*grain3(v*.22+ring.y));
   v+=r*(ring.x*b+1.22*ring.y*cross(dir,b));
   data.x=r*ring.x;
   v.x*= -side;
   v.y*=uP[0];
   v.z+=float(i<3?i:i-6)*43.;
   return v;
 }
 if(g==10){
   float k=float(i/16)+uSeed;
   float z=hash(k+67.)*93.-38.;
   float bank=hash(k)>.57?1.:-1.;
   float x=shore(z,bank)+bank*hash(k+14.)*1.55;
   vec2 d=rot(f*2.41)*vec2(.49*t*t,(u-.5)*.18*sin(PI*t));
   return vec3(x+d.x,.46*abs(x-shore(z,bank))-.055+t*(.32+.54*hash(f+4.)),z+d.y);
 }
 if(g==8||g==9){
   float j=g==8?112.*u:float((i/2)%17)*7.;
   vec3 root=stair(j,g==8?i/2:i/34)+vec3(side*1.21,0,0);
   if(g==8)return root+vec3(.104*circle(t)+vec2(0,.68),0.);
   float rad=t<.12?.19:t<.64?.11:t<.83?.2:.91*(1.-t);
   return root+vec3(a.x*rad,t*1.29-.19,a.y*rad);
 }
 if(g==4){
   float j=float(i%112);
   vec2 r=circle(.125+u)*1.414214*(t>.94||t<.01?0.:1.);
   vec3 center=stair(j,i/112);
   vec3 edge=stair(j+.5*r.y,i/112);
   float span=fract((j+.5*r.y)/24.)-.5;
   float rise=sqrt(max(0.,1.-pow(abs(span)/.437,2.)));
   float soffit=min(-.61+rise*edge.y,center.y-.88);
   data=vec3(center.y,soffit,t);
   // Each step has a top and underside. Share boundary positions with its neighbor.
   return vec3(edge.x+r.x*1.32,t<.45?soffit:center.y,edge.z);
 }
 float k=float(g==5?i:i/13)+uSeed;
 float z=10.+hash(k+3.)*16.+floor(float(g==5?i:i/13)/11.)*39.;
 if(z>100.)z-=225.;
 float x=shore(z,-1.)-hash(k+9.)*3.;
 if((g==5?i:i/13)>=56){
   z=-13.+hash(k+8.)*6.;
   x=-10.-hash(k)*4.;
 }
 if((g==5?i:i/13)<5)x=shore(z,1.)+.84;
 float h=(3.+4.*hash(k))*uP[3];
 vec2 shift=.19*h*circle(k*.41);
 vec3 root=vec3(x,-.22,z);
 if(g==5){
   vec2 p=shift*t*t+a*.16*(1.-.47*t);
   return root+vec3(p.x,h*t,p.y);
 }
 float w=(2.*u-1.)*.35*sin(PI*t);
 vec2 leaf=rot(f*2.4)*vec2((1.38+hash(f))*t,w)*uP[3]+shift;
 return root+vec3(leaf.x,h+1.09*sin(PI*t)-hash(f)*1.44*t-abs(w)*.57,leaf.y);
}`,
 fragment:lagoon+`
vec3 strata(float t){
 vec3 c=vec3(1.45,.46,.29);
 if(t>.19)c=vec3(1.55,.79,.31);
 if(t>.29)c=vec3(1.56,1.06,.64);
 if(t>.43)c=vec3(1.27,.39,.54);
 if(t>.56)c=vec3(.96,.09,.33);
 if(t>.64)c=vec3(.52,.26,.71);
 if(t>.75)c=vec3(1.2,.53,.64);
 if(t>.86)c=vec3(1.5,.88,.52);
 return c;
}
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float sh){
 float grit=brush(p*1.6);
 float l=dot(uSun,n)+.2*(grit-.5);
 float light=smoothstep(-.03,.045,l)*sh;
 float height=p.y+2.8*sin(p.x*.22+p.y*.16)+3.16*sin(.234*p.z+.11*p.y);
 if(g==3)height=data.x*1.58+2.*sin(uv.x*9.);
 height+=.14*grit+.96*grain3(p*.28);
 height+=.39*sin(.87*height+.12*p.z)+.12*sin(2.4*height+p.x*.06);
 float band=height*uP[1]*.18;
 float seams=grain3(vec3(height*10.,.18*p.x,.16*p.z));
 float layers=grain3(vec3(.18*p.y,1.,height*24.));
 vec3 c=strata(fract(band))*(.76+.28*seams+.22*layers);
 c=mix(c,vec3(1.56,1.14,.69),.46*smoothstep(.69,.8,layers));
 c*=1.-.22*smoothstep(.72,.82,seams);
 if(g==4)c=vec3(1.45,1.18,.79);
 if(g==10)c=vec3(.15,.77,.44)+vec3(.53,.24,-.14)*uv.y;
 if(g==5)c=vec3(.53,.24,.12);
 if(g==6){
  if(abs(uv.x-.5)>.13 && fract(uv.y*15.-abs(uv.x-.5))<.17)discard;
  c=vec3(.63,.99,.14);
 }
 c*=mix(vec3(.47,.32,.64),vec3(.86+.21*l),light)*(.85+.3*grit);
 c+=vec3(.07,.048,.14)*(1.-light);
 if(g==4)c=mix(vec3(.76,.4,.43),vec3(1.48,1.17,.73),.48*light+.5*step(.3,n.y)+.31*step(data.x-.035,p.y));
 if(g==4&&p.y<data.y+.27)c=mix(c,vec3(.99,.64,.41),.72);
 if(g==8||g==9)c=mix(vec3(.52,.22,.34),vec3(1.42,1.06,.56),.44+.51*l);
 if(g==0)c=lagoon(p,v,.72+.28*sh,.22);
 return air(c,p,vec3(1.12,.71,.77),.006);
}`
}

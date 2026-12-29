// A syrup estuary. The clear skins share a back layer with their inclusions.
export default {
 id:'jelly',name:'Jelly Basin',water:true,transmission:true,
 camera:[-.85,2.25,-17,4,11,54],
 views:[[0.,1.5,27,174,11,65],[3.9,2.9,5,-64,43,78]],
 sun:[-.62,.52,.86],shadow:38,
 params:[
  ['Gel height',.45,1.5,1,.01],['Firmness',.2,1.6,.73,.01],
  ['Damping',0,1,.32,.01],['Wave speed',3,18,9,.1],
  ['Translucency',0,1,.84,.01],['Bubble density',0,1,.72,.01],
  ['Arch twist',-2,2,.8,.01],['Tide',0,1,.3,.01]
 ],
 labels:['Mould','Arch','Dew garden','Pearls'],
 parts:`int part(int g,int i){
   if(g==0)return 1000+i;
   if(g==1)return 1000+i/32;
   if(g==2)return 2000+i;
   if(g==3)return 2000+i/16;
   if(g==4||g==5)return 3000+i/7;
   if(g==6)return 2000+i/35;
   if(g==7)return 4000+i/13;
   if(g==11||g==12)return 2000+i;
   return 0;
 }`,
 staticGroups:[9,10],
 groups:[
  [0,104,39,29,4], [1,12,7,32*14,1], // fluted skins and air bubbles
  [2,128,48,7,4],[3,16,14,16*7,4], // arched grotto and pendant drops
  [4,8,7,7*38,1],[5,12,7,7*38,1],
  [6,22,12,35*7,1], // trapped bubbles follow each arch
  [7,10,6,13*20,1],[8,145,150,1,1],[9,1,1,1,7],[10,300,9,2,1],
  [11,28,16,7,5],[12,104,18,7,7] // falling gel and capillary waves
 ],
 common:`
vec2 ring(float a){return vec2(cos(a),sin(a));}
vec3 radial(vec2 q,float h){return vec3(q.x,h,q.y);}
float randJ(int i){return hash(float(i)+13.+uSeed*17.4);}
float sq(float v){return v*v;}
vec3 sphere(float a,float v){return radial(ring(a)*sin(v*PI),cos(v*PI));}
float river(float z){return 2.*sin(.13*z);}
float bank(vec2 q){
 float d=abs(q.x-river(q.y));
 return -.77+.13*sin(q.x*1.42)+.08*sin(q.y*.76)+smoothstep(2.,11.,d)*
       (2.6+.8*cos(q.y*.42-sin(q.x*.38))+.46*sin(q.x*.64))-uP[7];
}
// A shell expanding from each contact. Crests overlap and lose energy with distance.
float pulse(vec3 p){
 p.y*=engTransform.w;
 p+=engTransform.xyz;
 float wave=0.;
 for(int j=0;j<8;j++){
   vec4 h=uTouches[j];
   float t=uTime-h.w;
   if(h.w<0.||t>10.||t<0.)continue;
   float d=length(p-h.xyz), a=(d-uP[3]*t)*(.63+.51*uP[1]);
   if(abs(a)<9.)wave+=cos(1.82*a)*exp(-.118*a*a-(.12+.62*uP[2])*t);
 }
 return clamp(wave,-1.65,1.65);
}
// Low-frequency bending mode for a whole mould, shared by its bubbles.
vec3 bendMode=vec3(0);
vec3 wobble(vec3 p){
 float f=pulse(p)/(.55+.7*uP[1]);
 return p+p.y*bendMode+vec3(.27*f+.065*sin(p.y*.77+1.3*uTime),-.62*f,.22*f);
}
vec3 mould(int i){
 if(i==0)return vec3(-10,7.5,-1);
 if(i==1)return vec3(12,9.,3);
 if(i==2)return vec3(-7.7,12.,10);
 if(i==3)return vec3(11.,5.7,-9.);
 if(i==4)return vec3(-8.,4.5,-14.);
 if(i==5)return vec3(14.,15.,14.);
 if(i==6)return vec3(-10,10,25);
 if(i==7)return vec3(9,9,26);
 if(i==8)return vec3(-8.,10.,-26.);
 if(i==9)return vec3(10.,9.,-24.);
 float a=float(i)*2.4;
 return radial(ring(a)*(i<21?41.:60.),5.+15.*randJ(i));
}
float widthOf(int i){return i==1?7.1:(i<10?4.55:8.)+1.4*randJ(i+75);}
float outlet(int i){return .5+.116*cos(float(i)*2.4);}
`,
 vertex:`
vec3 cave(int k,float t){
 if(k>=4){
   float s=float(k-4);
   float twist=uP[6]*cos(t)*3.5;
   return vec3(9.*cos(t)+1.5*sin(t+s),(.75+.25*sin(t))*sin(t)*(10.2-.8*s+twist)*uP[0],
               2.+4.*s+twist+2.4*cos(3.*t+.9*s)*uP[6]);
 }
 float z=17.+float(k)*2.7;
 return vec3(6.7*cos(t)+river(z),sin(t)*(7.5+.63*sin(z))*uP[0],z);
}
vec3 skin(int g,int i,float a,float t){
 vec2 cs=ring(a);
 if(g==0){
   vec3 m=mould(i);
   // Rounded shoulders on a tapered, ribbed blancmange mould.
   float b=max(0.,t-.42)*PI/.58*.5;
   float h=min(1.,t/.42)*.65+.35*sin(b);
   float w=sin(8.*a)+.36*sin(16.*a-1.57);
   float r=widthOf(i)*cos(b)*(1.-.24*h+.088*w);
   return radial(m.xz+cs*r,h*uP[0]*m.y-.52);
 }
 if(g==2){
   vec2 f=ring(t*TAU);
   float r=1.74+.16*cos(6.*a);
   if(i>=4)r*=1.+.066*cos(6.*TAU*t+a+float(i))+.16*sin(2.*a);
   return cave(i,a*.5)+vec3(r*f.x*ring(a*.5),1.94*f.y);
 }
 // Rolling banks extending out to the skyline.
 vec2 q=vec2(a/PI-1.,t*2.-1.);
 q*=vec2(28,36)+60.*pow(abs(q),vec2(5.));
 return radial(q,bank(q));
}
vec3 model(int g,int i,vec2 uv,out vec3 data){
 float a=uv.x*TAU,t=uv.y;vec2 cs=ring(a);
 vec3 ball=sphere(a,t);
 data=ball;
 if(g==0||g==1){
   int k=g==0?i:i/32;
   vec3 center=mould(k)*vec3(1.,.52*uP[0]*engTransform.w,1.)+engTransform.xyz;
   float rate=(9.+3.*uP[1])*inversesqrt(.28*mould(k).y*uP[0]+.6);
   bendMode.x=.014*sin(1.22*uTime+float(k));
   for(int j=0;j<8;j++){
     vec4 h=uTouches[j];
     if(h.w<0.||uTime-h.w>11.)continue;
     vec3 d=center-h.xyz;
     float distance=max(length(d)-widthOf(k),0.);
     float age=uTime-h.w-distance/uP[3];
     if(age<0.)continue;
     float amp=sin(age*rate)*exp(-age*(.76+uP[2])-.097*distance);
     bendMode+=.16*(normalize(d+.01)*vec3(1.,.45,1.)-vec3(0,.37,0))*amp;
   }
   bendMode=clamp(bendMode,-.32,.32);
 }
 if(g==0||g==2||g==8){
   float v=clamp(t,.0002,.9998);
   vec3 p=wobble(skin(g,i,a,v));
   vec3 du=wobble(skin(g,i,a+.003,v))-p;
   vec3 dv=wobble(skin(g,i,a,v-.0005))-p;
   data=normalize(cross(du,dv)+vec3(0,1.e-14,0));
   return wobble(skin(g,i,a,t));
 }
 if(g==1||g==6){
   int k=i/32;
   vec3 m=mould(k);
   float r=.052+.41*sq(randJ(i+28));
   if(float(i%32)>=32.*uP[5])r=0.;
   vec3 p=radial(m.xz+ring(2.4*float(i))*widthOf(k)*(.36+.26*randJ(i)),(.28+.53*randJ(i+7))*m.y*uP[0]);
   if(g==6){
      float u=float(i%35);
      p=cave(i/35,PI*(.095+.81*fract(.618*u+.23)));
      p+=vec3(1.1*randJ(i)-.55,.8*randJ(i+79)-.4,1.6*randJ(i+84)-.8);
      r=(.092+.52*pow(randJ(i+43),4.))*step(u+.5,35.*uP[5]);
   }
   float stretch=1.+.37*pulse(p);
   vec3 scale=vec3(1./sqrt(stretch),stretch,1./sqrt(stretch));
   data=ball/scale;
   return wobble(p)+r*ball*scale;
 }
 if(g==3){
   float u=.2+.6*randJ(i);
   float len=.33+randJ(i+6)*(.95+.24*sin(uTime+float(i)));
   if(i%16==0){u=outlet(i/16);len=.89;}
   vec3 p=cave(i/16,PI*u);p.y-=1.5+len*.72;
   float neck=.044+.2*exp(-sq((ball.y+.8)*3.))+.16*max(0.,ball.y);
   vec3 scale=vec3(neck,len,neck);data=ball/scale;
   return wobble(p)+scale*ball;
 }
 if(g==11||g==12){
   // The droplet and both wave crests share a single impact clock.
   // Evaluate gravity after the arch's height edit so impact stays at Y=0.
   vec3 root=cave(i,PI*outlet(i))-vec3(0.,2.93,0.);
   float Y=engTransform.y+root.y*engTransform.w;
   if(Y<=0.)return vec3(0.);
   float fall=sqrt(Y/4.9), period=4.1+.77*randJ(i+232)+fall;
   float age=mod(uTime+1.82*float(i),period)-1.;
   if(g==11){
     if(age>fall+.04)return vec3(0.);
     float swell=smoothstep(-1.,-.05,age);
     float pinch=exp(-42.*sq(age))*.64;
     vec3 p=mix(wobble(root),root,smoothstep(0.,.3,age));
     p.y-=(.14*swell+4.9*sq(max(0.,age)))/engTransform.w;
     vec3 stretch=vec3(1.,(1.14+pinch)/engTransform.w,1.);
     data=ball/stretch;
     return p+.182*swell*stretch*ball;
   }
   float lag=age-fall;
   if(lag<0.||lag>2.)return vec3(0.);
   float radius=max(0.,.21+2.75*lag+.52*(t-.5));
   float lift=.145*exp(-lag*1.13);
   float y=lift*sq(sin(TAU*t))-.019;
   data=radial(-lift*12.*sin(2.*TAU*t)*cs,1.);
   return radial(root.xz+radius*cs,(y-engTransform.y)/engTransform.w);
 }
 if(g==4||g==5){
   int k=i/7;
   float z=-18.+float(k/2)*2.45+randJ(k);
   vec2 q=vec2(river(z)+(k%2==1?1.:-1.)*(5.+randJ(k+9)*1.35),z);
   float y=bank(q);
   float h=.23+sq(randJ(i))*1.58;
   vec2 dir=ring(2.4*float(i));
   float u=g==5?1.:t;
   vec3 p=radial(q+dir*(.2+.52*u*u),y+u*h-.09);
   p.x+=.16*h*u*(sin(uTime*2.9+float(i))*.29+pulse(p));
   return wobble(p)+(g==4?radial(.021*cs,0.):(.055+.118*randJ(i+11))*ball);
 }
 if(g==7){
   float z=-25.+55.*randJ(i+282);
   float r=.02+.23*pow(randJ(i+123),6.);
   vec3 p=vec3(river(z)+15.*(randJ(i)-.5),11.*randJ(i+92)+.37*sin(uTime+float(i)),z);
   return wobble(p)+r*ball;
 }
 if(g==9)return vec3((uv.x-.5)*185.,0,(t-.5)*185.);
 float d=float(i)+1.;
 return radial(cs*(69.+31.*d+9.*t),(14.+33.*noise(cs*6.+d)+17.*cos(11.*a+d))*sin(t*PI)-2.);
}`,
 sky:`
vec3 horizon(vec3 d){
 float s=max(dot(d,uSun),0.);
 return mix(vec3(.91,.56,.68),vec3(.12,.32,.66),smoothstep(-.05,.53,d.y))
       +vec3(1.,.74,.38)*pow(s,14.);
}
vec3 sky(vec3 d){
 vec3 c=horizon(d);
 vec2 plane=d.xz/(max(d.y,.025)+.14);
 float streak=fbm(plane*vec2(1.45,4.6));
 c=mix(c,vec3(1.15,.94,.81),smoothstep(.52,.87,streak)*.31);
 return c+vec3(2.5,2.4,1.18)*pow(max(dot(d,uSun),0.),490.);
}`,
 fragment:`
vec3 raspberry=vec3(.92,.067,.29);
vec3 orange=vec3(1.,.37,.08);
vec3 grape=vec3(.48,.147,.73);
vec3 lagoon=vec3(.16,.72,.81);
vec3 sugar=vec3(1.06,.93,.7);
vec3 flavor(int k){
 if(k%4==3)return grape;
 if(k%4==2)return raspberry;
 return k%4==0?orange:mix(grape,raspberry,.68);
}
// The sky and two long, broken highlights reflected from the bright estuary.
vec3 luster(vec3 ray){
 float w=dot(ray,uSun);
 float h=ray.y+.13*cos(5.*ray.x);
 float strip=smoothstep(.36,.4,h)*(1.-smoothstep(.45,.53,h));
 float env=.45*strip+smoothstep(.1,.42,h)*.51;
 return mix(vec3(.09,.03,.135),vec3(.81,.96,1.),env)
    +3.9*sugar*pow(max(w,0.),128.)
    +1.18*pow(max(ray.y,0.),6.)
    +vec3(1.55,1.24,.96)*exp(-178.*sq(ray.y-.57*ray.x-.62))*max(-ray.z,0.);
}
vec3 behind(vec3 p,vec3 n,vec3 v,float width){
 if(engPass!=0)return horizon(-v);
 vec4 q=engVP*vec4(p+width*refract(-v,n,.81),1.);
 vec2 uv=.5+.5*q.xy/max(.1,q.w);
 vec4 back=texture(engBehind,uv);
 float front=1./gl_FragCoord.w;
 // Avoid pulling a foreground object into the glass.
 if(exp2(back.a*8.)-1.9<front){
   q=engVP*vec4(p,1.);
   back=texture(engBehind,.5+.5*q.xy/q.w);
 }
 return back.rgb*2.;
}
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float shadow){
 float a=TAU*uv.x,t=uv.y;
 if(g==9||g==12){
    vec3 q=p*vec3(1.7,1.,5.)+.58*uTime;
    float traveling=pulse(p);
    vec2 bend=vec2(grain3(q.yzx),grain3(q.xzy+1.3))-.5;
    bend+=.27*(grain3(q*2.9)-.5)+traveling*.67;
    n=normalize(vec3(bend.x*.15,1,bend.y*.24));
    if(g==12){n=normalize(n+vec3(data.x,0.,data.z));bend+=data.xz;}
    float angle=1.-max(0.,dot(v,n));
    vec3 c=mix(vec3(.23,.67,.72)*(.63+.37*shadow),reflection(p,.049*bend),.27+.72*angle*angle);
    float sheen=max(dot(uSun,reflect(-v,n)),0.);
    return c+2.*pow(sheen,112.)*sugar+pow(abs(traveling),2.)*.61;
 }
 bool smoothBody=g<4||g==5||g==6||g==7||g==8||g==11;
 if(smoothBody)n=normalize(data);
 if(dot(v,n)<0.)n=-n;
 float d=dot(n,v),rim=pow(1.-d,2.7);
 float diffuse=clamp(dot(n,uSun)*.54+.46,0.,1.);
 vec3 light=luster(reflect(-v,n)),c;
 if(g==0||g==2||g==3||g==11){
    int k=g==0?i:g==3?i/16+2:i+2;
    float h=g==0?p.y/(mould(i).y*uP[0]):.5;
    vec3 fruit=flavor(k);
    if(g!=0&&k>=6){
       float u=g==2?uv.x:g==11||i%16==0?outlet(k-2):.2+.6*randJ(i);
       fruit=k==6?mix(raspberry,orange,smoothstep(.3,.85,u)):k==7?grape:lagoon;
    }
    vec3 col=mix(fruit*.45+grape*.18,fruit,smoothstep(.12,.68,h));
    float through=sq(max(0.,dot(-v,uSun)));
    vec3 under=behind(p,n,v,g==0?2.:g==2?1.1:.23);
    float bulk=clamp(.3+.63*d-.28*h,.13,.93);
    vec3 trans=mix(vec3(1.),col,.27+.65*bulk);
    c=mix(col*(.61+.45*diffuse),under*trans*(.66+.52*through),uP[4]);
    c+=fruit*(.185+.26*through+.18*diffuse)*(.25+.75*d);
    // Tiny trapped bubbles suspended in the skin.
    float speck=grain3(p*7.);
    c+=.84*sugar*smoothstep(.943,.987,speck)*uP[5];
    c=mix(c,light,.08+.64*rim)+.22*max(light-.75,0.);
    float glancing=pow(1.-d,4.);
    c+=.28*sugar*through*rim+.18*glancing*mix(lagoon,fruit,d);
    if(g!=0)c+=.095*fruit+.16*light;
    if(g==3||g==11)c+=.11*sugar;
 }else if(g==8){
    vec3 col=mix(lagoon,flavor(2),smoothstep(0.,1.72,p.y)*.86);
    c=mix(col,sugar,.18)*(.55+.52*shadow*diffuse)+(.13+.38*rim)*light;
    c+=.64*smoothstep(.88,.98,grain3(p*11.));
 }else if(g==10)c=flavor(i)*(.47+.53*diffuse);
 else if(g==4)c=vec3(.43,.27,.33)+rim*.36;
 else {
    c=mix(g==5?flavor(i):mix(lagoon,grape,.55),sugar,.17+.52*diffuse);
    c=c*.45+.67*light+rim*.68;
    c+=1.18*pow(max(0.,dot(n,normalize(v+vec3(.4,.72,-.3)))),38.);
 }
 // Luminous stress bands follow the travelling crests.
 if(g==0||g==2||g==6||g==8)c+=.44*vec3(.71,.86,1.)*sq(abs(pulse(p)));
 return mix(c,horizon(-v),1.-exp(-.00038*uFog*dot(p-uEye,p-uEye)));
}`
}

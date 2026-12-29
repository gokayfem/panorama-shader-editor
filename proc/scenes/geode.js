// Three connected mineral chambers. The shell actually parts at its faults,
// so the same cut, shadows and silhouettes can be seen from either side.
export default {
 id:'geode',name:'Living Geode',
 camera:[-.4,1,-14,4,15,66],
 views:[[-.5,1.6,24.9,5,13,66],[0,2.4,-23,175,11,64]],
 sun:[-.52,1,.52],shadow:56,water:true,
 params:[
  ['Growth',0,1.75,1,.01],['Branch angle',0,1.55,1,.01],
  ['Prism width',.45,1.5,1,.01],['Mineral bands',0,2,1,.01],
  ['Dispersion',0,2,1,.01],['Fissure width',0,1.8,1,.01],
  ['Motes',0,1.5,.85,.01],['Crystal points',.08,2.25,1,.01]
 ],
 groups:[
  [2,6,3,90*13],     // clusters rooted in the floor
  [5,6,3,8*13],      // planted quartz
  [3,6,3,180*9],     // crystals growing inward from the walls
  [4,6,3,430*7,1],   // beds of smaller amethyst and pyrite
  [6,7,4,650],       // basalt rubble
  [7,1,1,1,3],       // spring
  [0,194,290,1],     // bedrock
  [1,83,204,2],      // two halves of the vault
  [9,46,204,2,3],    // outer shell
  [10,1,204,2,1],    // cut edges of the fissure
  [8,2,2,1500,1]      // dust
 ],
 staticGroups:[0,1,2,3,4,6,7,9,10],
 labels:['Quartz','Wall crystal','Druse','Basalt','Planted crystal'],
 parts:`int part(int g,int i){
    if(g==2)return 1000+i/13;
    if(g==3)return 2000+i/9;
    if(g==4)return 3000+i/7;
    if(g==6)return 4000+i;
    if(g==5)return 5000+i/13;
    return 0;
 }`,
 common:`
float die(int i){return hash(float(i)+19.*uSeed);}
float sq(float x){return x*x;}
vec2 circle(float a){return vec2(cos(a),sin(a));}
float vault(float z){
    float neck=exp(-sq((abs(z)-21.)*.205));
    float wall=1.-smoothstep(49.,60.,abs(z));
    return wall*(19.-2.*sin(.29*z)-13.*neck);
}
float bed(vec2 p){
    float x=p.x-2.*sin(.32*p.y),z=p.y;
    float rim=smoothstep(3.,18.,abs(x));
    float peak=(1.-smoothstep(.3,5.,length(p-vec2(1,3))));
    float ground=3.4*rim+2.2*peak-.53;
    ground+=4.*smoothstep(50.,60.,abs(z));
    float far=smoothstep(15.,54.,max(abs(p.x),abs(p.y)-35.));
    if(far>.001){
        float ridges=pow(1.-abs(2.*fbm(p*.034)-1.),3.);
        ground+=far*(6.+28.*fbm(p*.051)+20.*ridges);
    }
    return ground+(.65+4.*rim+peak)*(1.4*fbm(.38*p)-.53);
}
float fault(float z){
    return 1.84+.18*noise(vec2(z*.63,3.))+.06*sin(z*.44);
}
float gap(float z){
    float a=abs(mod(z+10.,38.)-19.);
    return uP[5]*(.035+.115*noise(vec2(.36*z,9.)))*(1.-smoothstep(4.,11.,a));
}
vec3 stone(float a,float z){
    vec2 p=vec2(a*12.,z);
    float w=vault(z)*(.83+.29*fbm(p*.34)+.03*sin(2.1*z+cos(4.*a)));
    return vec3(w*circle(a)*vec2(1.,1.22)-vec2(0.,2.),z);
}
vec3 mineral(vec3 p){
    vec3 cyan=vec3(.205,.67,.86),rose=vec3(1.,.4,.26),amethyst=vec3(.51,.28,.85);
    return mix(mix(cyan,rose,smoothstep(16.,32.,p.z)),amethyst,smoothstep(16.,32.,-p.z));
}
`,
 vertex:`
vec3 model(int g,int i,vec2 uv,out vec3 data){
    data=vec3(0.);
    float u=uv.x,v=uv.y;
    if(g==0){
        vec2 p=(uv-.5)*vec2(46.*194./112.,119.*290./208.);
        vec2 outer=max(vec2(0),abs(p)-vec2(23.,59.5));
        p+=sign(p)*outer*outer*vec2(.76,.33);
        return vec3(p.x,bed(p),p.y);
    }
    if(g==1||g==9||g==10){
        float z=(v-.5)*120.;
        float edge=fault(z)+(i==0?-1.:1.)*gap(z);
        float a=g==10?edge:mix(i==0?0.:PI,edge,u);
        vec3 p=stone(a,z);
        if(g==1)return p;
        float outward=(g==10?u:1.)*min(1.,.15*vault(z));
        float extra=2.+2.8*fbm(vec2(a*10.,z*.43));
        p.xy+=circle(a)*extra*outward;
        return p;
    }
    if(g==7)return vec3(44.*(u-.5),0.,118.*(v-.5));
    if(g==8){
        float z=94.*die(i+427)-47.;
        vec3 q=vec3(28.*die(i+213)-14.,mod(die(i+967)*17.+.24*uTime,17.),z);
        q.xz+=.33*circle(.49*uTime+float(i));
        float size=.043*uP[6]*die(i+77);
        float blink=.72+.28*sin(float(i)+2.*uTime);
        vec2 dir=normalize(uEye.xz-q.xz+vec2(.001));
        vec3 horizontal=vec3(dir.y,0,-dir.x);
        vec3 vertical=cross(normalize(uEye-q),horizontal);
        return q+size*blink*(horizontal*(u-v)+vertical*(u+v-1.));
    }
    int count=g==3?9:g==4?7:g==6?1:13;
    int k=i/count,j=i%count;
    int id=k+171*g;
    vec2 p=vec2(33.*die(id+301)-16.5,105.*die(id)-52.5);
    float size=1.,lean=0.,age=uP[0];
    if(g==2){
        p.x=sign(p.x)*(7.+abs(p.x)*.53);
        size=1.5+6.8*die(k+79);
        if(k==0){p=vec2(1,3);size=11.9;lean=.095;}
        if(k==1){p=vec2(7,-7);size=6.2;lean=-.18;}
        if(k==2){p=vec2(-6,-9);size=3.6;lean=.33;}
        if(k==3){p=vec2(-4,20);size=5.;lean=-.67;}
        if(k==4){p=vec2(4,21);size=4.3;lean=.87;}
        if(k==5){p=vec2(6,38);size=13.;lean=.34;}
        if(k==6){p=vec2(-7,41);size=9.;lean=-.32;}
        if(k==7){p=vec2(1,-39);size=10.;lean=-.38;}
    }
    if(g==4||g==6){
        if(k<20)p=vec2(1,3)+3.9*die(id+15)*circle(TAU*die(id));
        else if(k<40)p=vec2(sign(p.x)*(3.+3.*die(id+17)),-6.-6.*die(id));
        if(p.y<-5. && p.y>-17. && abs(p.x)<2.9)
            p.x=sign(p.x)*(2.94+.8*die(k+114));
        size=.28+1.4*sq(die(id+73));
    }
    vec3 root=vec3(0);
    if(g==2||g==4||g==6)root=vec3(p.x,bed(p),p.y);
    if(g==6){
        vec3 q=vec3(circle(TAU*u)*sin(PI*v),cos(PI*v)).xzy;
        float form=.9+.4*noise(q.xz*2.+float(i));
        return root+q*form*size*vec3(.77,.5,1.);
    }
    if(g==3){
        float a=.18+2.78*die(id+26), z=p.y;
        size=(2.1+6.35*sq(die(id+147)))*min(1.,.06*vault(z));
        if(k==0){a=1.4;z=-36.;size=11.;}
        if(k==1){a=1.08;z=39.;size=9.;}
        if(abs(a-fault(z))<gap(z))return vec3(0);
        root=stone(a,z);
        if(z>-4.&&z<18.&&root.y>10.)size*=mix(.07,1.,smoothstep(5.,12.,abs(root.x)));
        lean=a+PI*.5;
    }
    if(g==5){
        vec4 touch=uTouches[k];
        if(touch.w<0.)return vec3(0.);
        root=touch.xyz;
        size=5.35;
        age*=mix(.08,1.,smoothstep(0.,1.6,uTime-touch.w));
        if(root.y>bed(root.xz)+2.4)
            lean=atan(root.x,max(.0001,abs(6.-root.y))*(root.y>6.?-1.:1.));
    }
    // Younger crystals fan out later from a common seed.
    float f=float(j)/float(count);
    float growth=max(0.,age-.27*f)/(1.-.27*f);
    float len=size*growth*(j==0?1.:.66+.26*die(i+371)-.45*f);
    float w=len*(.118+.06*die(i+237))*uP[2];
    float cap=1.24*uP[7];
    vec2 disk=circle(u*TAU)*(v>.01 && v<.99?1.:0.);
    float h=v>.99?len:v>.49?len-cap*w:-.23*len;
    // Carry local coordinates in units of the prism radius to trace its back face.
    data=vec3(disk.x,(h-len)/max(w,.0001)+cap,disk.y);
    vec3 q=vec3(w*disk.x,h,w*disk.y);
    q.xy=rot(uP[1]*(j==0?0.:.29+f*.69+.11*die(i)))*q.xy;
    q.x-=size*(.22*f+.08)*min(1.,growth)*sign(f);
    q.xz=rot(2.4*float(j)+6.*die(id+51)-(g==2&&k==0?.55:0.))*q.xz;
    q.xy=rot(lean)*q.xy;
    return root+q;
}
`,
 sky:`
const vec3 horizon=vec3(.89,.79,.7);
vec3 sky(vec3 d){
    float mu=max(dot(d,uSun),0.);
    vec3 day=mix(horizon,vec3(.09,.24,.44),smoothstep(.08,.91,d.y));
    vec2 uv=d.xz/max(.08,d.y)*vec2(1.,2.)+uTime*.002;
    float haze=fbm(uv*1.8)+.08*fbm(uv*11.);
    day+=vec3(.52,.49,.4)*smoothstep(.48,.84,haze)*smoothstep(.08,.3,d.y);
    day+=vec3(.96,.77,.64)*(.37*pow(mu,12.)+1.6*smoothstep(.998,.99999,mu));
    // Eyes adapt to the lower ambient light under the vault.
    return day+vec3(1.23)*(1.-smoothstep(13.,24.,uEye.y));
}
`,
 fragment:`
vec3 spectrum(float x){
    vec3 c=.5+.5*cos(6.283*vec3(x,x-.32,x-.66));
    return c*c;
}
float beam(vec3 p,vec2 axis){
    vec2 column=p.xz-(p.y-16.)*axis;
    vec2 q=vec2(column.x+6.2,mod(column.y+10.,38.)-19.);
    float s=uP[5];
    return s*exp(-sq(q.x/(3.4*s+.08))-sq(q.y*.114));
}
// Intersect the eye segment with a fan of daylight. Keep it anchored to
// the roof, including when the viewer goes underneath the shaft.
vec3 air(vec3 p,vec3 v,vec2 axis){
    float dist=length(p-uEye);
    vec2 origin=uEye.xz-(uEye.y-16.)*axis;
    vec2 vel=v.y*axis-v.xz;
    float z=38.*floor(((p.z+uEye.z)*.5+10.)/38.)+9.;
    vec2 delta=vec2(-6.2,z)-origin;
    float t=clamp(dot(delta,vel*vec2(1.,.14))/
                (.0001+dot(vel,vel*vec2(1.,.14))),0.,dist);
    vec3 center=uEye-t*v;
    float y=origin.y+t*vel.y;
    // Fade near the saddle to the next chamber.
    float gate=1.-smoothstep(15.7,19.,abs(z-.5*(p.z+uEye.z)));
    float ray=gate*beam(center,axis)*smoothstep(-3.,15.,center.y);
    float veil=grain3(vec3(y*.96,t*.027,uTime*.025));
    ray*=uFog*(.39+.46*veil+.33*grain3(vec3(y*3.9,.17,uTime*.02)))*min(dist*.15,1.);
    return vec3(1.,.9,.76)*ray;
}
// Predict the reflection of the major features of the room at a facet.
// This is a local lighting model, independent of the camera heading.
vec3 sheen(vec3 ray,vec3 jewel){
    float f=dot(ray,uSun),rim=exp(-28.*abs(f-.78));
    float band=exp(-12.*abs(ray.y+.23));
    return .11*jewel + vec3(.99,.88,.75)*smoothstep(.8,.99,f)
         + jewel*(rim+.59*band)
         + vec3(.72,.83,1.)*pow(max(0.,dot(ray,vec3(.79,.47,-.39))),9.);
}
// Distance from an interior ray to each outward facing half-space.
void plane(vec3 q,vec3 ray,vec3 side,inout float dist,inout vec3 norm){
    float speed=dot(ray,side);
    if(speed<=.0001)return;
    float t=max(0.,(.8660254-dot(side,q))/speed);
    if(t<dist){dist=t;norm=normalize(side);}
}
vec3 quartz(int i,vec2 uv,vec3 q,vec3 p,vec3 n,vec3 v,vec3 jewel,float direct){
    // Orthonormal change of frame between world and prism lattice.
    vec3 tx=normalize(dFdx(p)),tz=normalize(cross(tx,dFdy(p)));
    vec3 bx=normalize(dFdx(q)),bz=normalize(cross(bx,dFdy(q)));
    mat3 frame=mat3(tx,cross(tz,tx),tz)*transpose(mat3(bx,cross(bz,bx),bz));
    vec3 through=refract(-v,n,.648);
    vec3 ray=transpose(frame)*through;
    vec3 normal=vec3(0,-1.,0.);
    float dist=6.;
    vec2 nn=vec2(.8660254,.5);
    for(int j=0;j<6;j++){
        plane(q,ray,vec3(nn.x,0,nn.y),dist,normal);
        plane(q,ray,vec3(nn.x,.698407/uP[7],nn.y),dist,normal);
        nn=mat2(.5,.8660254,-.8660254,.5)*nn;
    }
    vec3 exitRay=frame*reflect(ray,normal);
    vec3 back=q+dist*ray;
    vec3 outside=reflect(-v,n);
    float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
    float tip=smoothstep(.38,.73,uv.y);
    // Smoky inclusions and parallel growth strata under the polished face.
    vec3 sampleP=mix(q,back,.44)+float(i%43);
    float cloud=grain3(sampleP*1.63);
    float lace=grain3(sampleP*4.81+cloud*2.);
    float frost=pow(max(0.,.57*cloud+.55*lace),3.);
    float veins=.44*grain3(sampleP*15.)+.19*grain3(sampleP*48.);
    float fracture=abs(lace+veins-.86);
    float shatter=exp(-fracture*29.)*smoothstep(.33,.7,cloud);
    float striation=grain3(vec3(q.x,q.y*64.,q.z));
    vec3 tint=mix(jewel,vec3(.79,.89,1.),.52*tip);
    vec3 c=tint*(.14+.25*frost+.38*shatter+.18*direct);
    c+=sheen(exitRay,jewel)*tint*(.83+.57*tip);
    c+=sheen(outside,jewel)*(.2+.52*rim);
    // Refracted light fans into a spectrum inside a subset of the facets.
    float angle=dot(exitRay,uSun);
    float colorBand=1.+angle*2.2+.078*back.y+.035*lace;
    float prism=exp(-sq((colorBand-.69)*6.35));
    c+=spectrum(2.9*colorBand+.87)*prism*uP[4]*(.42+.49*tip);
    float joint=min(abs(q.y),(.5-abs(fract(uv.x*6.)-.5)));
    float edge=.009/(.017+abs(joint));

    float inclusion=grain3(sampleP*24.+.8*cloud);
    c+=pow(inclusion,13.)*(.52+frost)*mix(vec3(1.,.8,.52),tint,.42);
    c+=min(1.,direct)*tint*(.26+.4*abs(dot(n,uSun)));
    c*=.48+.51*tip+.064*striation;
    c+=edge*(.12+tip*.72)*(.56+tint*.45);
    c+=direct*tip*.4*max(0.,dot(n,uSun));
    c+=1.4*pow(max(0.,dot(outside,uSun)),115.);
    return c;
}
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float shadow){
    vec2 axis=uSun.xz/uSun.y;
    vec3 jewel=mineral(p);
    float sun=shadow*uP[5],window=beam(p,axis);
    float dist=length(p-uEye);
    vec3 c;
    if(g==7){
        vec2 uv2=p.xz*vec2(.6,2.4);
        float t=.36*uTime;
        vec2 flow=vec2(grain3(vec3(uv2,t)),grain3(vec3(2.1*uv2,t+9.)))-.5;
        c=mix(.065*jewel,reflection(p,vec2(.006,.023)*flow),.85-.51*abs(v.y));
    }else if(g>=2&&g<=5){
        float h=die(i+27);
        vec3 hue=mix(jewel,jewel.brg,.36*h);
        if(g==4&&h<.14)hue=vec3(1.,.55,.16);
        c=quartz(i,uv,data,p,n,v,hue,.74*sun+window);
    }else if(g==8){
        c=vec3(.96,.86,.68)*(.82+3.*window);
    }else{
        float crag=grain3(p*2.);
        float fleck=grain3(p*16.+2.4*crag);
        float grit=grain3(p*62.);
        vec3 rock=vec3(.092,.094,.116)*(.52+.57*crag+.32*fleck+.28*grit);
        float strata=p.y+.4*p.x+3.2*grain3(p*.24)+crag*.2;
        float band=smoothstep(.82,1.,sin(13.*strata));
        float seam=max(0.,1.-36.*abs(fract(strata*.19)-.33));
        vec3 gold=vec3(1.,.58,.19);
        rock+=(jewel*.09*band*fleck+gold*seam*grit*.4)*uP[3];
        vec3 rough=normalize(n+vec3(.3*(crag-.45),.16*(fleck-.6),.35*(grit-.5)));
        c=rock*(.34+.19*n.y+1.12*max(0.,dot(rough,uSun))*sun);
        float glint=max(0.,dot(uSun,reflect(-v,rough)));
        c+=pow(glint,56.)*(.24+sun)*grit + window*.133*jewel;
        // Mineral seams glitter in a thin wet layer on the rock.
        c+=gold*seam*(fleck*grit)*(.26+window)*uP[3];
        c+=jewel*.138*pow(1.-clamp(dot(rough,v),0.,1.),4.);
    }
    // The fissures open onto daylight and a range of snowy peaks.
    if(g==9||((g==0||g==6)&&length(vec2(p.x,(p.y+2.)/1.22))>vault(p.z)*1.10)){
        float crag=grain3(p*.73);
        float rough=crag-.52+.43*(grain3(p*3.19)-.5);
        float snow=smoothstep(.51,.66,n.y+.39*rough)*smoothstep(14.,26.,p.y);
        vec3 slope=mix(vec3(.22,.187,.244)*(1.+.67*rough),vec3(.92,.95,1.),snow);
        slope*=vec3(.39,.47,.56)+vec3(.99,.72,.53)*shadow*max(0.,dot(uSun,n));
        return mix(slope,horizon,1.-exp(-.008*dist*uFog));
    }
    float mist=1.-exp(-uFog*dist*(.008+.00057*dist));
    return mix(c,.42*jewel,mist)+air(p,v,axis);
}
`
}

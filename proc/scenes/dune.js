export default {
 id:"dune", name:"Ochre Vale",
 camera:[-7,7.8,-26,15,4,58],
 views:[[21,2,-11,-44,15,64],[-23,14,21,128,-9,66]],
 sun:[1,.49,.38], shadow:55, water:true,
 params:[
  ["Ring radius",4,9,7,.1],["Orb size",.16,.55,.37,.01],
  ["Ring turn",-90,90,6,1],["Dune height",3,9,6,.1],
  ["Spire height",.6,1.6,1,.01],["Palm height",.6,1.5,1,.01]
 ],
 groups:[
  [0,276,244,1], [1,1,1,1,3], [2,160,18,3], [3,96,64,1],
  [4,4,7,28], [5,4,3,25], [6,40,16,90,1],
  [7,10,24,24], [8,15,1,288], [9,2,1,17280]
 ],
 common:`
float die(int i) { return hash(float(i)+uSeed*37.); }
float sq(float x){ return x*x; }
vec2 circle(float a){ return vec2(cos(a),sin(a)); }
float crest(float z){return -5.+2.*sin(z*.102);}
float land(vec2 p){
    float x=p.x-crest(p.y);
    float mainDune=exp(-abs(x)*(x<0.?.12:.27)-sq(.036*p.y));
    float sand=.65+.42*sin(p.y*.27+sin(.42*p.x))+.20*sin(.49*p.x-.26*p.y);
    float lake=length((p-vec2(19,16))/vec2(20,27));
    sand-=2.*(1.-smoothstep(.72,1.06,lake+.06*sin(p.x*.6)));
    float wave=.14*p.x+.056*p.y+1.18*sin(p.y*.083)+.5*sin(.11*p.x);
    float hills=sq(1.-abs(sin(wave)))*(.9+.42*sin(p.y*.151));
    return sand + uP[3]*(mainDune + hills*smoothstep(1.,1.4,lake)
                       *smoothstep(15.,37.,length(p)));
}
vec3 ringCenter(int i){
    vec2 p=i==0?vec2(-5,0):i==1?vec2(-45,-41):vec2(62,26);
    return vec3(p.x,land(p)+.925*uP[0],p.y);
}
vec3 orbCenter(){
    return ringCenter(0)+vec3(0,uP[0]*(-.07+.072*sin(uTime*.68)),0);
}
vec3 haze(){return vec3(1.,.83,.76);}
`,
 vertex:`
vec3 boxRing(float u,vec2 r,float h){
    vec2 c=1.41421*circle(u*TAU+PI*.25)*r;
    return vec3(c.x,h,c.y);
}

vec3 palm(int i,float t){
    vec2 p=i<4?vec2(8,-9):i<10?vec2(28,-9):i<16?vec2(38,19)
            :i<20?vec2(8,41):vec2(-21,-19);
    vec2 dir=circle(2.4*float(i));
    p+=dir*(1.+2.*die(i+72));
    float h=land(p)-.2+t*(2.6+2.*die(i+12))*uP[5];
    p+=t*t*.48*dir;
    return vec3(p.x,h,p.y);
}

vec3 model(int g,int i,vec2 uv,out vec3 data){
    float u=uv.x,t=uv.y;
    data=vec3(0);
    if(g==0){
        // Concentrate samples at the oasis and follow the knife-edge crest.
        vec2 p=2.*uv-1.;
        p=p*(52.+240.*pow(abs(p),vec2(4.)));
        p.x+=crest(p.y);
        float h=land(p);
        data=normalize(vec3(h-land(p+vec2(.06,0)),.06,h-land(p+vec2(0,.06))));
        return vec3(p.x,h,p.y);
    }
    if(g==1) return vec3((u-.5)*110.,0,(t-.5)*100.);
    if(g==2){
        // Revolve a bevelled profile with a recessed concentric channel.
        vec2 profile[10]=vec2[10](vec2(1,0),vec2(1,.088),vec2(.98,.12),
            vec2(.86,.12),vec2(.835,.104),vec2(.83,.072),vec2(.80,.072),
            vec2(.785,.109),vec2(.748,.109),vec2(.718,0));
        vec2 r=profile[int(round(min(t,1.-t)*18.))]*uP[0];
        vec3 p=vec3(circle(TAU*u)*r.x,r.y*sign(t-.5));
        p.xz=rot(radians(uP[2])+float(i)*1.1)*p.xz;
        return ringCenter(i)+p;
    }
    if(g==3){
        data=vec3(circle(TAU*u)*sin(PI*t),cos(PI*t));
        return orbCenter()+uP[0]*uP[1]*data;
    }
    if(g==4){
        vec2 center=i==0?vec2(9,13):i==1?vec2(26,10):i==2?vec2(17,29):
                    circle(float(i)*2.4)*(43.+45.*die(i+24));
        if(i>=3 && center.y>35. && abs(center.x)<6.)center.x-=21.;
        float base=i==0?3.:max(0.,land(center));
        float h=(i<2?12.:6.+10.*die(i+46))*uP[4];
        float radii[8]=float[8](2.,2.,1.67,1.67,1.48,.91,.82,0.);
        float levels[8]=float[8](-6.,.28,.28,.63,.63,h,h+.1,h+.1);
        int k=int(round(7.*t));
        vec3 p=boxRing(u,vec2(radii[k]),levels[k]);
        p.xz=rot(.24)*p.xz;
        if(k>=5)p.y+=.36*p.x;
        return p+vec3(center.x,base,center.y);
    }
    if(g==5){
        // The last tread opens into a square landing under the spire.
        float k=float(i);
        vec3 p=boxRing(u,vec2(3.,i==24?3.:.2)*step(.2,t)*step(t,.8),
                         t<.5?-4.:.12*(k+1.));
        return p+vec3(9.,0.,i==24?13.:.6+.4*k);
    }
    if(g==6){
        vec2 c=circle(float(i)*2.4)*(72.+102.*die(i+99));
        float h=8.+17.*die(i+64);
        vec2 d=circle(u*TAU);
        float r=4.+8.*die(i+91);
        r*=1.2+1.6*exp(-5.*t)-.4*t+.04*sin(35.*t);
        r*=.75+.44*noise(d*6.+float(i)+.36*t);
        if(t>.99)r=0.;
        vec2 p=c+d*r;
        return vec3(p.x,-3.+t*h+2.5*noise(p*.57),p.y);
    }
    if(g==7){
        vec2 c=circle(TAU*u)*(.077+.08*exp(-13.*t)+.04*pow(t,10.));
        return palm(i,t)+vec3(c.x,0,c.y);
    }
    if(g==9 && i>=12672){
        // Small fans of grass clustered along the banks.
        int bush=(i-12672)/32;
        vec2 p=palm(bush/6,0.).xz+circle(6.28*die(bush))*(.38+die(bush+76));
        float h=land(p)-.07;
        float size=.22+.5*die(bush+127);
        p+=rot(float(i)*2.4)*vec2(.06+size*.78*u*u*die(i),.039*(t-.5)*(1.-u));
        h+=size*u*(.65+.54*die(i+7)-u*.34);
        return vec3(p.x,h,p.y);
    }
    // Arched fronds with paired, folded leaflets.
    int f=g==8?i:i/44;
    float a=2.4*float(f)+.07*sin(1.35*uTime+float(f));
    float size=1.05+.66*die(f+18);
    float s=g==8?u:(float((i/2)%22)+.3+.75*u)/23.;
    float w=g==8?(t-.5)*.026:t*.22*sin(s*PI)*float(i%2*2-1);
    float lift=.67+.72*die(f+38);
    vec2 p=size*rot(a)*vec2(s+abs(w)*(.98+.2*u),w);
    float h=size*(s*(lift-1.18*s)-abs(w)*(.43+.9*s+.15*abs(u-.5)));
    return palm(f/12,1.)+vec3(p.x,h,p.y);
}
`,
 sky:`
vec3 sky(vec3 d){
    float y=max(d.y,0.);
    vec3 c=mix(vec3(1.03,.88,.71),vec3(.631,.551,.69),smoothstep(0.,.29,y));
    c=mix(c,vec3(.215,.337,.61),smoothstep(.18,.88,y));
    vec2 p=d.xz/(.22+y);
    float clouds=fbm(p*vec2(1.5,5.)+vec2(uTime*.012,1.8*noise(p)));
    c+=vec3(.31,.23,.17)*smoothstep(.43,.79,clouds+.11*(grain3(vec3(p*vec2(14,72),0))-.5));
    float moon=distance(d,normalize(vec3(.64,.49,1.)));
    c=mix(c,vec3(.98,.89,.81),1.-smoothstep(.055,.057,moon));
    float r=distance(d,uSun);
    return c+vec3(1.,.83,.58)*(.88*exp(-3.7*r)+3.*(1.-smoothstep(.033,.035,r)));
}
`,
 fragment:`
vec3 sandLight(vec3 n,float sh){
    float l=dot(n,uSun);
    vec3 fill=vec3(.337,.205,.24)+.07*n.y;
    return sqrt(fill*fill + vec3(1.14,.427,.092)*sh*max(l,0.));
}

vec3 landNormal(vec2 x){
    vec2 e=vec2(.07,0.);
    return normalize(vec3(land(x-e)-land(x+e),.14,land(x-e.yx)-land(x+e.yx)));
}

// Trace nearby dune silhouettes and the inner wall of the ring in the orb.
vec3 chrome(vec3 p,vec3 r){
    vec3 a=(p-ringCenter(0))/uP[0],b=r;
    mat2 m=rot(-radians(uP[2]));
    a.xz=m*a.xz;
    b.xz=m*b.xz;
    float h=dot(a.xy,b.xy);
    float q=max(dot(b.xy,b.xy),.00001);
    vec3 hit=a+b*(sqrt(h*h+q*(.74*.74-dot(a.xy,a.xy)))-h)/q;
    if(abs(hit.z)<.115)return vec3(.57,.16,.06)*(.83-hit.x+.4*abs(hit.z));
    if(r.y<.13){
        float t=.2;
        for(int j=0;j<22;j++){
            vec3 x=p+r*t;
            float y=land(x.xz);
            float delta=x.y-max(y,0.);
            if(delta<.045*t){
                vec3 c=y<0.?vec3(.22,.68,.73):sandLight(landNormal(x.xz),1.);
                return mix(c*.75,haze(),min(.7,t*.006));
            }
            t+=max(.2,delta*.58);
        }
    }
    return sky(r)*mix(vec3(.99,1.,1.1),vec3(.28,.48,.64),smoothstep(.04,.9,r.y));
}

vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float shadow){
    float range=distance(uEye,p);
    float l=max(0.,dot(n,uSun))*shadow;
    float fleck=grain3(p*67.)-.5;
    float mineral=grain3(p*2.7)-.5;
    float grit=grain3(p*14.)-.5;
    if(g==2||g==4||g==5||g==6){
        // Surface gradient of granular stone in the local tangent plane.
        float h=.012*mineral+.005*grit+.001*fleck;
        if(g==6) h+=.36*grain3(p*vec3(1.,.25,1.))+.12*grain3(.8*p);
        vec3 dx=dFdx(p), dy=dFdy(p);
        vec3 tx=cross(dy,n), ty=cross(n,dx);
        float det=dot(dx,tx);
        n=normalize(n-sign(det)*(tx*dFdx(h)+ty*dFdy(h))/max(abs(det),.000001));
        l=max(0.,dot(n,uSun))*shadow;
    }
    vec3 c;
    if(g==0){
        n=mix(n,normalize(data),smoothstep(.32,.72,abs(p.x-crest(p.z))));
        float wave=p.x*24.+8.*p.z+9.*noise(p.xz*1.1)+2.*sin(p.z*3.);
        float ripple=sin(wave+.56*sin(wave))*(1.-smoothstep(.7,3.,fwidth(wave)));
        n.x+=.155*ripple*max(0.,n.y-.46)*(.92+mineral);
        c=sandLight(normalize(n),shadow);
        c*=1.+.019*ripple+.10*fleck+.04*grit+.18*(grain3(320.*p)-.5)+.05*mineral;
        c*=mix(.73,1.,smoothstep(0.,.23,p.y));
    }else if(g==1){
        vec2 a=p.xz*vec2(2.,6.)+uTime*.63;
        vec2 wave=vec2(noise(a),noise(a*1.4-uTime))-.5;
        vec3 mirror=reflection(p,wave*vec2(.003,.01));
        c=mix(mix(vec3(.19,.51,.46),vec3(.018,.30,.34),smoothstep(.02,1.,-land(p.xz)))*(.6+.4*shadow),mirror,.17+.79*pow(1.-abs(v.y),3.));
        vec3 wn=normalize(vec3(wave.x*.2,1.,wave.y*.24));
        c+=.046*wave.y+3.*shadow*pow(max(0.,dot(wn,normalize(uSun+v))),360.);
    }else if(g==2){
        float k=min(uv.y,1.-uv.y)*18.;
        c=vec3(.395,.139,.092)+vec3(.65,.28,.06)*l;
        c+=vec3(.35,.24,.14)*pow(max(dot(n,normalize(uSun+v)),0.),22.);
        c*=1.-.47*smoothstep(4.,5.,k)*(1.-smoothstep(6.,7.,k));
        if(abs(k-2.87)<.032 || abs(k-7.45)<.092)c=vec3(1.,.59,.20)*(.82+l);
        float stain=grain3(p*vec3(6.,.65,6.));
        c*=.88+.23*stain+.29*mineral+.25*grit+.17*fleck;
        float joint=abs(fract(36.*uv.x+.5)-.5);
        c*=.77+.23*smoothstep(0.,.012,joint);
        c+=vec3(.22,.14,.09)*pow(1.-abs(dot(v,n)),3.);
    }else if(g==3){
        vec3 r=reflect(-v,normalize(data));
        c=chrome(p,r)+vec3(1.6)*pow(max(dot(r,uSun),0.),115.);
    }else if(g==4||g==5||g==6){
        c=mix(vec3(.31,.18,.152),vec3(.98,.64,.40),sqrt(l));
        float layers=grain3(p*vec3(.35,9.,.35)+.7*mineral);
        float streak=grain3(p*vec3(3.,.3,3.));
        c*=.73+.31*layers+.23*streak+.23*mineral+.24*grit+.18*fleck;
        c*=.78+.22*smoothstep(.03,.5,p.y);
        if(g==4){
            // Nested engraved frames on each face.
            vec2 f=abs(vec2(fract(uv.x*4.),uv.y*7.-4.)-.5);
            float rim=min(.41-f.x,4.*(.47-f.y));
            if(rim>0.&&rim<.14)c*=rim<.045||rim>.10?.65:1.18;
        }
        if(g==5)c*=1.15;
    }else if(g==7){
        c=vec3(.41,.21,.15)*(.63+l+.13*sin(211.*uv.y+4.*grit+3.*mineral));
    }else{
        c=vec3(.071,.139,.083)+vec3(.46,.48,.14)*(l+.33*die(i)+.23*shadow*abs(dot(n,uSun)));
    }
    float mist=1.-exp(-pow(range*.0076*uFog,1.65));
    return mix(c,mix(vec3(.73,.54,.66),haze(),smoothstep(-.48,.63,dot(-v,uSun))),mist);
}
`
}

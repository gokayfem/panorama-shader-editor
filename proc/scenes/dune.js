export default {
 id:"dune", name:"Ochre Vale",
 camera:[-7,7.8,-26,15,4,58],
 views:[[21,2,-11,-44,15,64],[-23,14,21,128,-9,66]],
 sun:[1,.54,-.22], shadow:55, water:true,
 params:[
  ["Ring radius",4,9,7,.1],["Orb size",.16,.55,.37,.01],
  ["Ring turn",-90,90,6,1],["Dune height",3,9,6,.1],
  ["Spire height",.6,1.6,1,.01],["Palm height",.6,1.5,1,.01]
 ],
 groups:[
  [0,420,360,1], [1,1,1,1,3], [2,160,18,3], [3,96,64,1],
  [4,4,7,28], [5,4,3,25], [6,40,16,90,1],
  [7,10,24,24], [8,22,2,288], [9,2,2,12672]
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
        return vec3(p.x,land(p),p.y);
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
        r*=.75+.38*noise(d*6.+float(i)+.36*t);
        if(t>.99)r=0.;
        vec2 p=c+d*r;
        return vec3(p.x,-3.+t*h+1.5*noise(p*.4),p.y);
    }
    if(g==7){
        vec2 c=circle(TAU*u)*(.077+.08*exp(-13.*t)+.04*pow(t,10.));
        return palm(i,t)+vec3(c.x,0,c.y);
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
    vec3 c=mix(vec3(1.06,.89,.75),vec3(.98,.72,.71),smoothstep(0.,.29,y));
    c=mix(c,vec3(.50,.53,.83),smoothstep(.18,.88,y));
    vec2 p=d.xz/(.22+y);
    float clouds=fbm(p*vec2(1.5,5.)+vec2(uTime*.012,1.8*noise(p)));
    c+=vec3(.16,.12,.09)*smoothstep(.36,.75,clouds);
    float moon=distance(d,normalize(vec3(.64,.49,1.)));
    c=mix(c,vec3(1.13,.99,.84),1.-smoothstep(.055,.057,moon));
    float r=distance(d,uSun);
    return c+vec3(1.,.83,.58)*(.5*exp(-4.*r)+3.*(1.-smoothstep(.033,.035,r)));
}
`,
 fragment:`
vec3 sandLight(vec3 n,float sh){
    float l=dot(n,uSun);
    vec3 shade=mix(vec3(.38,.17,.32),vec3(.78,.30,.22),.45+.45*l);
    vec3 hot=mix(vec3(.99,.47,.26),vec3(1.02,.73,.43),max(0.,l));
    return mix(shade,hot,sh*smoothstep(-.09,.13,l));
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
    float fleck=noise(p.xz*51.+p.y*33.)-.5;
    vec3 c;
    if(g==0){
        n=mix(landNormal(p.xz),n,smoothstep(30.,80.,length(p.xz)));
        float wave=p.x*24.+8.*p.z+9.*noise(p.xz*1.1)+2.*sin(p.z*3.);
        float ripple=sin(wave+.56*sin(wave))*(1.-smoothstep(.7,3.,fwidth(wave)));
        c=sandLight(normalize(n),shadow);
        c*=.94+.071*ripple+.07*fleck+.09*noise(.57*p.xz);
        c*=mix(.73,1.,smoothstep(0.,.23,p.y));
    }else if(g==1){
        vec2 a=p.xz*vec2(2.,6.)+uTime*.63;
        vec2 wave=vec2(noise(a),noise(a*1.4-uTime))-.5;
        vec3 mirror=reflection(p,wave*vec2(.006,.016));
        c=mix(vec3(.02,.69,.67)*(.6+.4*shadow),mirror,.22+.46*pow(1.-abs(v.y),3.));
        c+=.18*wave.y;
    }else if(g==2){
        float k=min(uv.y,1.-uv.y)*18.;
        c=vec3(.42,.067,.068)+vec3(.65,.28,.06)*l;
        c+=vec3(.35,.24,.14)*pow(max(dot(n,normalize(uSun+v)),0.),22.);
        c*=1.-.47*smoothstep(4.,5.,k)*(1.-smoothstep(6.,7.,k));
        if(abs(k-2.87)<.032 || abs(k-7.45)<.092)c=vec3(1.,.59,.20)*(.82+l);
        c+=.03*fleck;
    }else if(g==3){
        vec3 r=reflect(-v,normalize(data));
        c=chrome(p,r)+vec3(1.6)*pow(max(dot(r,uSun),0.),115.);
    }else if(g==4||g==5||g==6){
        c=mix(vec3(.42,.15,.22),vec3(1.04,.59,.31),sqrt(l));
        c*=.97+.07*noise(vec2(.21*p.x+p.z,p.y*6.))+.09*fleck;
        if(g==4){
            // Nested engraved frames on each face.
            vec2 f=abs(vec2(fract(uv.x*4.),uv.y*7.-4.)-.5);
            float rim=min(.41-f.x,4.*(.47-f.y));
            if(rim>0.&&rim<.14)c*=rim<.045||rim>.10?.65:1.18;
        }
        if(g==5)c*=1.15;
    }else if(g==7){
        c=vec3(.41,.21,.15)*(.63+l+.13*sin(120.*uv.y));
    }else{
        c=vec3(.09,.23,.20)+vec3(.38,.43,.12)*(l+.19*die(i));
    }
    float mist=1.-exp(-pow(range*.0076*uFog,1.65));
    return mix(c,haze(),mist);
}
`
}

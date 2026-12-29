export default {
 id:'tide',name:'The Orrery',
 camera:[0,2,-24,0,14,58],
 views:[[10,9,-11,-42,6,67],[-18,8,17,135,-8,64]],
 sun:[-.43,.17,1],shadow:49,water:true,
 params:[
   ['Sphere radius',4,9,6.65,.05],['Axial tilt',-65,65,-24,1],
   ['Orbit angle',-180,180,15,1],['Ring width',.4,1.8,1,.01],
   ['Colonnade height',3,12,6.2,.1],['Wave height',0,2,.85,.01],
   ['Cloud cover',0,1,.57,.01]
 ],
 groups:[
   [0,180,12,9], [1,112,16,1], [2,48,24,10], [3,60,10,4],
   [4,112,14,1], [5,32,9,64], [6,36,8,64], [7,48,18,8],
   [8,18,19,90], [9,360,5,3,1], [10,1,1,1,3],
   [11,16,2,600,1], [12,4,5,1320,1], [13,6,2,40,1]
 ],
 common:`
vec2 circle(float a){return vec2(cos(a),sin(a));}
vec3 polar(vec2 xz,float y){return vec3(xz.x,y,xz.y);}
float random(int i){return hash(float(i)+uSeed*9.4);}
vec3 hub(){return vec3(0,3.4+uP[0],0);}
vec3 revolve(vec3 q,int j){
    if(j==0)return q;
    if(j==1){q.yz=rot(PI*.5)*q.yz; q.xz=rot(.43)*q.xz; return q;}
    if(j==2)q.yz=rot(.38)*q.yz;
    if(j>=4){
        q.yz=rot(j==4||j==5? PI*.5 : 1.26*float(j-4))*q.yz;
        q.xz=rot(float(j-4)*PI*.46 + radians(uP[2]) + uTime*(j<6?.09:-.13))*q.xz;
    }
    q.xy=rot(radians(uP[1]))*q.xy;
    return q;
}
vec3 island(int i){
    float angle=TAU*(float(i)+.45)/8.;
    float r=37.+6.*random(i+118);
    return polar(r*circle(angle),0.);
}
vec2 lily(int i){
    float cl=float(i/25);
    vec2 center=circle(2.4*cl+.9)*(11.+15.*random(i/25+61));
    return center+3.*circle(78.*random(i))*sqrt(random(i+333));
}
`,
 vertex:`
vec3 ball(vec2 uv){
    vec2 q=circle(PI*(uv.y-.5));
    return polar(q.x*circle(uv.x*TAU),q.y);
}
vec3 model(int g,int i,vec2 uv,out vec3 data){
    data=vec3(0);
    float r=uP[0], t=uv.y, a=TAU*uv.x;
    vec2 ring=circle(a);
    if(g==0){
        // Lathe the raised edges of each graduated band.
        const vec2 profile[13]=vec2[13](
          vec2(-1,-1),vec2(.85,-1),vec2(1.2,-.94),vec2(1.2,-.79),
          vec2(.8,-.76),vec2(.8,.76),vec2(1.2,.79),vec2(1.2,.94),
          vec2(.85,1),vec2(-1,1),vec2(-1.04,.8),vec2(-1.04,-.8),vec2(-1,-1));
        vec2 q=profile[int(round(t*12.))];
        float radius=i<6?1.-.043*float(i):.61-.15*float(i-6);
        float w=i==0?.072:i==2?.062:i<4?.037:.017;
        data.y=q.y;
        return hub()+revolve(polar(ring*(radius+.013*q.x),w*q.y*uP[3]),i)*r;
    }
    if(g==1){
        // Flared pedestal with turned mouldings.
        const vec2 foot[17]=vec2[17](
          vec2(3.,.98),vec2(3.,1.22),vec2(2.93,1.29),vec2(2.86,1.3),
          vec2(2.85,1.44),vec2(2.58,1.5),vec2(1.97,1.65),vec2(1.5,1.92),
          vec2(1.28,2.18),vec2(1.11,2.52),vec2(1.08,2.87),vec2(1.22,2.9),
          vec2(1.25,3.06),vec2(1.1,3.15),vec2(1.18,3.25),vec2(1.18,3.45),vec2(0,3.45));
        vec2 q=foot[int(round(t*16.))];
        return polar(ring*q.x,q.y);
    }
    if(g==2){
        vec3 q=ball(uv);
        data=q;
        if(i==0)return hub()+q*r*.163;
        if(i==1)return hub()+revolve(q*vec3(.016,1.11,.016),3)*r;
        if(i<=3)return hub()+revolve(vec3(0,i==2?1.06:-1.06,0),3)*r+q*r*.042;
        int j=6+(i-4)/2;
        vec2 angle=circle(PI*float(i)+uTime*.26*float(j-5)+.7);
        return hub()+r*(q*(.043-.009*float(j-6))+revolve(polar(angle*(.61-.15*float(j-6)),0.),j));
    }
    if(g==3){
        float b=.5*PI*uv.x;
        vec2 q=circle(TAU*t);
        vec2 side=circle(PI*.5*float(i)+.65);
        vec2 section=vec2(sin(b),-cos(b))*(1.027+.018*q.x);
        return hub()+r*polar(side*section.x+.015*vec2(-side.y,side.x)*q.y,section.y);
    }
    if(g==4){
        int j=int(round(t*14.));
        float radius=j==14?0.:9.-.55*float(j/2);
        return polar(ring*radius,-.19+.17*float((j+1)/2));
    }
    int temple=i/8;
    float h=uP[4]*(.8+.46*random(103+temple));
    if(g==5){
        const vec2 col[10]=vec2[10](vec2(.53,0),vec2(.53,.045),
          vec2(.4,.05),vec2(.41,.09),vec2(.35,.1),vec2(.29,.91),
          vec2(.4,.92),vec2(.43,.95),vec2(.53,.96),vec2(.53,1.));
        vec2 q=col[int(round(t*9.))];
        return island(temple)+polar(circle(float(i)*PI/4.)*4.+q.x*ring,1.+h*q.y);
    }
    if(g==6){
        // A vaulted bay between two columns.
        vec2 ray=circle((float(i)+.5)*PI/4.);
        vec2 q=circle(TAU*t);
        vec2 arch=circle(uv.x*PI)*(1.54+.36*q.y);
        return island(temple)+polar((3.695+.33*q.x)*ray+vec2(-ray.y,ray.x)*arch.x,1.+h+arch.y);
    }
    if(g==7){
        h=uP[4]*(.8+.46*random(103+i))+2.65;
        const vec2 roof[19]=vec2[19](
          vec2(8,-1),vec2(8,.36),vec2(7,.36),vec2(7,.66),
          vec2(6,.66),vec2(6,1),vec2(0,1),vec2(0,0),
          vec2(4.5,0),vec2(4.5,.63),vec2(4.8,.72),vec2(4.8,.96),
          vec2(4.,1.),vec2(3.9,1.87),vec2(3.5,2.75),vec2(2.8,3.47),
          vec2(1.7,4.),vec2(.2,4.24),vec2(0,5.6));
        int j=int(round(t*18.));
        vec2 q=roof[j];
        if(j>=7)q.y+=h;
        return island(i)+polar(ring*q.x,q.y);
    }
    if(g==8){
        vec3 pos=island(i%8)+polar(circle(70.*random(i+423))*(5.25+2.*random(i+167)),.32);
        float radius=pow(max(0.,sin(PI*t)),.51)*(.6-.23*t+.27*noise(ring*8.+t*17.));
        return pos+polar(ring*radius,t*(4.+9.*random(i+796)));
    }
    if(g==9){
        float dist=65.+36.*float(i);
        float f=fbm(ring*8.+23.*float(i)+.34*uSeed);
        float peak=dist*(.027+pow(f,3.)*(.36+.06*float(i)));
        return polar((dist+t*7.+noise(ring*95.+3.*t)*3.)*ring,t*peak-.18);
    }
    if(g==10)return polar(420.*(uv-.5),0.);
    if(g==11){
        float angle=a*.97+28.*random(i);
        return polar(lily(i)+t*circle(angle)*(.16+.19*random(i+195)),.012+.02*t*t+.01*random(i+237));
    }
    if(g==12){
        int j=i/12;
        vec2 petal=vec2(.19*t,.056*(2.*uv.x-1.)*sin(PI*t));
        float y=(.1+.09*float(i%2))*t*t;
        return polar(lily(j*5)+rot(float(i)*PI/6.+random(j))*petal,.04+y);
    }
    float x=uv.x*2.-1.;
    float b=uTime*.1+float(i/10)*1.7+random(i)*.27;
    vec2 q=vec2(29.+x*.6+random(i+42)*6.,.16*(1.-abs(x))*(t-.5)-x*x*.12);
    return polar(rot(b)*q,13.+4.*sin(b*2.)+2.*random(i+634)+abs(x)*.25*sin(uTime*4.+a*.12+float(i)));
}
`,
 sky:`
vec3 dusk(vec3 d){
    float e=max(0.,d.y);
    float h=clamp(.49+.51*dot(d,uSun),0.,1.);
    float flare=exp(-5.*length(d-uSun));
    vec3 c=mix(vec3(.58,.35,.57),vec3(1.,.62,.46),h*h);
    c=mix(c,vec3(.22,.41,.64),smoothstep(.04,.42,e));
    c=mix(c,vec3(.022,.062,.21),smoothstep(.3,.9,e));
    return c+vec3(1.,.91,.34)*flare;
}
vec3 sky(vec3 d){
    float dist=length(d-uSun);
    vec3 c=dusk(d);
    vec2 stars=d.xz/(1.+max(d.y,0.))*330.;
    float a=noise(floor(stars));
    c+=smoothstep(.35,.66,d.y)*step(.977,a)*exp(-26.*dot(fract(stars)-.5,fract(stars)-.5));
    vec2 plane=d.xz/(.16+max(d.y,0.));
    vec2 q=plane*vec2(1.24,2.3)+vec2(.007*uTime,.43*uSeed);
    q+=fbm(q*.8+73.)*1.16;
    float f=fbm(q)+.17*fbm(6.*q)-.76+.32*uP[6];
    float density=smoothstep(.0,.07,f)*smoothstep(-.03,.12,d.y)*uP[6]*1.55;
    vec3 bright=mix(vec3(1.,.48,.41),vec3(1.,.9,.57),exp(-dist*2.4));
    vec3 underside=mix(vec3(.75,.28,.4),vec3(.17,.14,.33),smoothstep(.08,.58,d.y));
    vec3 cloud=mix(bright,underside,smoothstep(.025,.24,f));
    c=mix(c,cloud,min(1.,density));
    return c + vec3(1.,.85,.48)*(1.85*(1.-smoothstep(.021,.026,dist))+1.4*exp(-dist*18.));
}
`,
 fragment:`
float pinstripe(float x,float w){
    float d=max(.0001,fwidth(x));
    return (1.-smoothstep(w,w+d,abs(fract(x+.5)-.5)))*clamp(1.-2.*d,0.,1.);
}
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float shadow){
    float range=length(p-uEye);
    if(g==10){
        vec2 ripple=p.xz*vec2(.96,3.);
        ripple+=vec2(uTime*.38,noise(ripple*.4));
        float near=1./(1.+range*.064);
        vec2 warp=vec2(noise(ripple),noise(ripple+7.))-.5;
        warp+=.55*(vec2(noise(ripple*3.1),noise(ripple*3.2+9.))-.5);
        vec3 ref=reflection(p,warp*vec2(.023,.079)*uP[5]*near);
        float glass=.43+.52*pow(1.-abs(v.y),2.);
        vec3 pool=mix(vec3(.045,.22,.27)+warp.x*.07,ref*vec3(.91,.94,1.),glass);
        return pool+.5*max(vec3(0),ref-.78);
    }
    if(g==2&&i!=1)n=normalize(data);
    vec3 reflected=reflect(-v,n);
    float direct=max(dot(n,uSun),0.)*shadow;
    vec3 light=vec3(.39,.34,.54)+max(n.y,0.)*vec3(.21,.25,.32)+direct*vec3(1.,.73,.39);
    float sun=pow(max(0.,dot(reflected,uSun)),62.)*shadow;
    float rim=pow(1.-abs(dot(n,v)),3.);
    float gild=0.;
    vec3 color;
    if(g<=3){
        gild=1.;
        color=vec3(.73,.34,.10);
        if(g==0){
            if(i<4 && abs(data.y)<.75){
                color=i==2?vec3(.028,.11,.22):vec3(.36,.135,.042);
                float marks=pinstripe(uv.x*180.,.067)*step(.48,abs(data.y));
                marks+=pinstripe(uv.x*36.,.025)*step(.21,abs(data.y));
                vec2 cell=vec2(fract(uv.x*36.)-.5,data.y*.35);
                float star=1.-smoothstep(.045,.066,min(abs(cell.x)+abs(cell.y)*.24,abs(cell.y)+abs(cell.x)*.24));
                gild=clamp(marks+star+.1,0.,1.);
            }
        }
        if(g==2 && i==0){
            float marble=fbm(data.xy*3.+data.z*.92+uTime*.13);
            return vec3(1.27,.55,.1)+vec3(.47,.77,.7)*smoothstep(.25,.76,marble)+rim;
        }
    }else if(g<=7){
        color=vec3(.75,.63,.61)+.13*noise(p.xz*7.+p.y);
        if(g==4){
            float r=length(p.xz);
            color*=.9-.19*pinstripe(64.*uv.x,.008)-.18*pinstripe(r*1.54,.017);
            gild=.72*pinstripe(r*.48,.008);
        }
        if(g==5)color*=.9+.1*cos(TAU*16.*uv.x);
        if(g==6)color*=1.-.24*pinstripe(uv.x*13.,.025);
        if(g==7&&uv.y>.661){
            color=vec3(.17,.34,.36);
            gild=max(.63*pinstripe(uv.x*24.,.03),step(.94,uv.y));
        }
    }else if(g==8)color=vec3(.10,.20,.16)*(.7+noise(uv*vec2(22,54)));
    else if(g==9)color=vec3(.24,.18,.32)+.074*noise(p.xy*.43);
    else if(g==11)color=vec3(.21,.4,.2)*(.64+.47*random(i))+.1*pinstripe(uv.x*9.,.024);
    else if(g==12)color=mix(vec3(1.,.48,.23),vec3(1.32,1.16,1.),smoothstep(.06,.42,uv.y));
    else color=vec3(.065,.037,.085);
    color*=light;
    if(gild>0.){
        vec3 gold=vec3(.99,.69,.29);
        float horizon=exp(-abs(reflected.y+.08)*5.);
        vec3 bronze=gold*(.12+.36*direct+.92*dusk(reflected)*(.5+.5*shadow)
                          +horizon*.21+2.*sun+rim*.35);
        bronze+=gold*.23*max(dot(n,normalize(hub()-p)),0.);
        color=mix(color,bronze,gild);
    }
    float haze=1.-exp(-.009*uFog*max(0.,range-10.));
    return mix(color,dusk(-v),haze);
}`
}

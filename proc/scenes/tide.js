export default {
 id:'tide',name:'The Orrery',
 camera:[0,2,-24,0,14,58],
 views:[[10,9,-11,-42,6,67],[-18,8,17,135,-8,64]],
 sun:[-.51,.195,1],shadow:49,water:true,
 params:[
   ['Sphere radius',4,9,6.65,.05],['Axial tilt',-65,65,-24,1],
   ['Orbit angle',-180,180,15,1],['Ring width',.4,1.8,1,.01],
   ['Colonnade height',3,12,6.2,.1],['Wave height',0,2,.85,.01],
   ['Cloud cover',0,1,.57,.01]
 ],
 groups:[
   [0,180,12,9], [1,112,16,1], [2,40,22,10], [3,60,10,4],
   [4,112,14,1], [5,32,9,64], [6,24,8,64], [7,48,18,8],
   [8,15,19,90], [9,1104,6,3,1], [10,1,1,1,3],
   [11,18,1,600,1], [12,2,5,1320,1], [13,6,2,40,1], [14,1,6,2160,1]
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
        float radius=pow(max(0.,sin(PI*t)),.51)*(.55-.31*t+.49*noise(ring*8.+t*17.+float(i)));
        return pos+polar(ring*radius,t*(4.+9.*random(i+796)));
    }
    if(g==9){
        float dist=65.+36.*float(i);
        float f=fbm(ring*8.+23.*float(i)+.34*uSeed);
        float peak=dist*(.025+(.84+.24*noise(ring*32.)+.12*noise(ring*219.))*pow(f,3.)*(.35+.085*float(i)));
        return polar((dist+t*10.+noise(ring*51.+1.7*t)*4.+noise(ring*153.+t*4.))*ring,t*peak-.18);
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
    if(g==14){
        // Fans of tapered rushes at the edge of each lily bed.
        vec2 origin=lily((i/30)*8);
        vec2 ray=circle(random(i+54)*TAU);
        float lean=random(i)*.65;
        vec2 blade=origin+ray*(lean*(.39+t*t));
        blade+=vec2(-ray.y,ray.x)*((uv.x-.5)*.046*(1.-t*t));
        float height=(.48+.87*random(i+27))*(1.-lean*.38);
        return polar(blade,-.04+height*t*(1.-lean*t*.27));
    }
    float x=uv.x*2.-1.;
    float b=uTime*.1+float(i/10)*1.7+random(i)*.27;
    vec2 q=vec2(29.+x*.6+random(i+42)*6.,.16*(1.-abs(x))*(t-.5)-x*x*.12);
    return polar(rot(b)*q,13.+4.*sin(b*2.)+2.*random(i+634)+abs(x)*.25*sin(uTime*4.+a*.12+float(i)));
}
`,
 sky:`
vec3 dusk(vec3 d){
    float h=max(0.,d.y), r=distance(d,uSun);
    vec3 horizon=mix(vec3(.73,.49,.57),vec3(1.,.57,.27),exp(-r*r));
    vec3 mid=vec3(.287,.48,.68), high=vec3(.045,.135,.29);
    vec3 base=mix(horizon,mid,smoothstep(-.02,.35,h));
    base=mix(base,high,smoothstep(.15,.84,h));
    return base+vec3(.62,.41,.155)*exp(-4.4*r);
}
// Curved high cloud deck. A second density probe along the light
// direction shades the underside and exposes the illuminated edges.
float cloudSheet(vec3 q){
    return .50*grain3(q)+.28*grain3(2.17*q.yzx+7.)+
           .14*grain3(4.73*q.zxy)+.08*grain3(q*10.2);
}
vec3 sky(vec3 d){
    float r=distance(d,uSun), h=max(0.,d.y);
    vec3 c=dusk(d);
    vec2 st=d.xz/(1.+h)*410.;
    vec2 off=fract(st)-.5;
    c+=smoothstep(.34,.76,h)*step(.992,engHash(floor(st)))*exp(-32.*dot(off,off));
    vec2 plane=(d.xz+uEye.xz*.00021)/(.045+h);
    vec3 q=vec3(plane*vec2(1.13,1.85)+vec2(1.3,7.1),.43*uSeed+.54);
    q.x+=uTime*.002;
    q.xy+=grain3(.84*q.yzx)*vec2(.98,.74);
    float field=cloudSheet(q);
    float cover=field+.046*grain3(q*24.)+.027*grain3(q*51.)-.745+.376*uP[6];
    float occlude=smoothstep(-.008,.108,cover)*smoothstep(.015,.12,h)*min(1.,uP[6]*2.2);
    float inward=cloudSheet(q+vec3(.30*uSun.xz,.05));
    float extinction=max(.0,cover+.46*(inward-field));
    float trans=exp(-8.*extinction);
    vec3 shade=mix(vec3(.56,.33,.41),vec3(.17,.137,.28),smoothstep(0.,.48,h));
    vec3 lit=mix(vec3(1.,.37,.205),vec3(1.45,1.12,.63),exp(-r*1.7));
    vec3 vapor=shade+lit*(.77*trans+.08*smoothstep(.0,.17,field-inward));
    c=mix(c,vapor,occlude);
    float disk=5.*(1.-smoothstep(.010,.013,r));
    return c + vec3(1.,.73,.35)*(disk+1.7*exp(-r*21.)+.19*exp(-r*3.));
}
`,
 fragment:`
float pinstripe(float x,float w){
    float d=max(.0001,fwidth(x));
    return (1.-smoothstep(w,w+d,abs(fract(x+.5)-.5)))*clamp(1.-2.*d,0.,1.);
}
vec3 relief(vec3 n, vec3 p, float h){
    vec3 x=dFdx(p), y=dFdy(p);
    vec3 b=cross(y,n), t=cross(n,x);
    float det=dot(x,b);
    return normalize(n-(dFdx(h)*b+dFdy(h)*t)*sign(det)/max(1e-8,abs(det)));
}
vec3 water(vec3 p,vec3 v,float shadow){
    vec3 a=vec3(p.xz*vec2(1.29,4.3),uTime*.48);
    vec3 b=vec3(rot(.48)*p.xz*vec2(5.9,14.3),-uTime*.95);
    float swell=sin(p.z*3.5+2.2*grain3(p*.4)+1.3*uTime);
    vec2 slopes=vec2(grain3(a)-.5,grain3(a+9.)-.5)*.102
              +vec2(grain3(b)-.5,grain3(b+3.)-.5)*.064;
    slopes.y+=.018*swell;
    slopes*=uP[5];
    vec3 n=normalize(vec3(slopes.x,1.,slopes.y));
    // Align the wave displacement with the camera as it turns.
    vec2 forward=normalize(v.xz+vec2(.0001));
    vec2 perturb=vec2(dot(slopes,vec2(-forward.y,forward.x))*.21,dot(slopes,forward)*1.04);
    float coast=smoothstep(8.9,11.,length(p.xz));
    vec3 ref=reflection(p,perturb*(.18+.82*coast)/(1.+length(p-uEye)*.044));
    float f=.055+.945*pow(1.-max(dot(n,v),0.),4.2);
    vec3 pool=mix(vec3(.014,.061,.105),vec3(.017,.13,.167),(.5+.5*shadow)*coast);
    vec3 c=mix(pool,ref*vec3(.88,.92,1.),sqrt(f));
    float highlight=max(0.,dot(n,normalize(v+uSun)));
    c+=vec3(2.,1.6,1.)*shadow*pow(highlight,1450.);
    return c;
}
// Broad sky and dark ground reflected in polished brass. Separate
// sun and core lobes keep the metal readable even from the shaded side.
vec3 brass(vec3 n,vec3 v,vec3 p,float shadow,float rough){
    vec3 d=reflect(-v,n);
    vec3 core=normalize(hub()-p);
    vec3 skyband=mix(vec3(.09,.08,.103),dusk(d)+.07,smoothstep(-.035,.075,d.y));
    float band=exp(-abs(d.y+.12)*10.);
    float light=pow(max(0.,dot(d,uSun)),mix(212.,31.,rough))*shadow;
    float internal=pow(max(dot(d,core),0.),38.);
    float rim=pow(1.-abs(dot(v,n)),4.);
    vec3 gold=mix(vec3(1.,.71,.348),vec3(1.,.94,.79),rim);
    vec3 env=skyband+band*.26+vec3(1.,.72,.37)*(light*2.8+internal*1.65);
    float ambient=.12+.14*max(dot(n,core),0.)+.24*max(dot(n,uSun),0.)*shadow;
    return gold*(ambient+env*(1.06-.46*rough));
}
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float shadow){
    float range=length(p-uEye);
    if(g==14){
        float light=.12+.44*uv.y+shadow*abs(dot(n,uSun))*.57;
        vec3 leaf=mix(vec3(.225,.285,.09),vec3(.75,.47,.142),random(i+14)*uv.y);
        return mix(leaf*light,dusk(-v),1.-exp(-.006*uFog*range));
    }
    if(g==10)return water(p,v,shadow);
    vec3 c=vec3(.05,.044,.057);
    float fine=grain3(p*23.), grain=grain3(p*4.), patina=grain3(p*1.33);
    float reliefHeight=.0008*fine;
    float metal=0., cavity=1.;
    if(g<=3){
        metal=1.;
        if(g==2&&i!=1)n=normalize(data);
        if(g==2&&i==0){
            float f=grain3(5.*data+.27*uTime)+.4*grain3(14.*data)+.17*fine;
            return mix(vec3(.97,.31,.041),vec3(2.,1.7,.93),smoothstep(.22,1.32,f))
              +pow(1.-abs(dot(n,v)),3.);
        }
        if(g==0){
            // Remove azimuthal facets while retaining the bevel normals.
            vec2 along=circle(uv.x*TAU);
            vec3 tangent=revolve(polar(vec2(-along.y,along.x),0.),i);
            n=normalize(n-tangent*dot(n,tangent));
            if(i<4 && abs(data.y)<.75){
                c=i==2?vec3(.045,.16,.21):vec3(.30,.17,.083);
                float k=abs(data.y);
                float marks=pinstripe(uv.x*360.,.062)*step(.52,k);
                marks+=pinstripe(uv.x*72.,.023)*step(.36,k);
                marks+=pinstripe(k-.65,.009);
                vec2 cell=vec2(fract(uv.x*36.)-.5,data.y*.4);
                float star=min(abs(cell.x)+abs(cell.y)*.25,abs(cell.y)+abs(cell.x)*.25);
                float lines=1.-smoothstep(.031,.042,star);
                lines+=pinstripe(length(cell)-.142,.003);
                metal=clamp(marks+lines+.21,0.,1.);
                cavity=.8+.2*smoothstep(0.,.13,.75-k);
                reliefHeight+=metal*.0019;
            }
        }
        if(g==1){
            vec3 along=polar(circle(uv.x*TAU+1.57),0.);
            n=normalize(n-along*dot(n,along));
            reliefHeight+=.016*(1.+cos(uv.x*TAU*48.))*smoothstep(1.5,2.,p.y)
                *(1.-smoothstep(2.7,3.,p.y));
        }
    }else if(g<=7){
        // Calcite veins cross warm porous stone. Water stains the lower steps.
        float marble=grain3(vec3(p.x+p.z,p.y*3.,p.z)*.55+grain*.14);
        float vein=1.-smoothstep(.01,.065,abs(marble-.49));
        c=vec3(.89,.81,.69)*(.86+.22*patina+.1*fine-.154*vein);
        c*=mix(.41,1.,smoothstep(.01,.56,p.y+.1*grain));
        float joint=0.;
        if(g==4){
            float r=length(p.xz);
            float course=(9.-r)/.55;
            joint=pinstripe(48.*uv.x+.5*floor(course+.005),.005);
            metal=.77*pinstripe(r*.48,.006);
            cavity=.77+.23*smoothstep(.0,.36,fract(uv.y*7.));
        }
        if(g==5){
            float groove=.5+.5*cos(TAU*16.*uv.x);
            reliefHeight+=.013*groove;
            cavity=.75+.25*groove;
            joint=pinstripe(uv.y*25.,.008)*step(.46,uv.y)*step(uv.y,.55);
        }
        if(g==6)joint=pinstripe(uv.x*13.,.023);
        if(g==7&&uv.y>.661){
            c=mix(vec3(.19,.15,.105),vec3(.09,.36,.34),patina+.23);
            metal=max(.69*pinstripe(uv.x*24.,.026),step(.94,uv.y));
            joint=pinstripe(uv.y*83.,.012);
        }
        cavity*=1.-.35*joint;
        reliefHeight+=.011*grain-.008*joint+.003*fine;
    }else if(g==8){
        float clump=grain3(p*9.);
        if(clump+.45*fine+.65*abs(dot(n,v))<.52)discard;
        c=vec3(.12,.245,.121)*(.21+grain+.74*clump);
        reliefHeight+=.11*clump;
    }else if(g==9){
        float rock=grain3(p*vec3(1.,.24,1.)*.71);
        reliefHeight+=rock*.7+patina*.12;
        c=vec3(.32,.252,.29)*(.64+.76*rock+.16*grain);
    }else if(g==11){
        c=vec3(.22,.38,.074)*(.53+.52*random(i)+.46*grain)+.036*pinstripe(uv.x*11.,.018);
        reliefHeight+=.008*grain;
    }else if(g==12){
        c=mix(vec3(1.,.33,.07),vec3(1.,.83,.88),smoothstep(.025,.37,uv.y));
    }
    n=relief(n,p,reliefHeight);
    float direct=max(dot(n,uSun),0.)*shadow;
    float bounce=max(0.,dot(n,normalize(hub()-p)))/(1.+.062*dot(p-hub(),p-hub()));
    vec3 fill=mix(vec3(.23,.146,.14),vec3(.60,.69,.89),.5+.5*n.y);
    c*=fill+direct*vec3(1.3,.89,.48)+bounce*vec3(.77,.33,.075);
    if(g==12)c+=vec3(.34,.22,.13)*uv.y;
    if(metal>0.)c=mix(c,brass(n,v,p,shadow,.52*patina+.23*grain),metal);
    float altitude=exp(-max(0.,p.y)*.125);
    float air=1.-exp(-(.005+.0045*altitude)*uFog*max(0.,range-8.));
    return mix(c*cavity,dusk(-v),air);
}`
}

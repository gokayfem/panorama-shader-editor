// The Cloud Kingdom. Cliffs and towers share local island coordinates.
// Bridges interpolate their endpoints, so changing the spacing moves both banks.
export default {
  id:'cloud',name:'Cloud Kingdom',
  camera:[2,33,-42,-4,3,58],
  views:[[-8,27,-23,29,17,69],[-23,9,-18,47,8,57]],
  sun:[-.856,.433,-.294],shadow:66,water:false,
  params:[
    ['Cloud level',2,47,21,.1],['Cloud tide',0,6,2,.1],['Wind',0,2,.82,.02],
    ['Island spacing',.88,1.66,1,.01],['Tower height',.56,1.45,1,.01],
    ['Arch depth',.25,1.7,1,.01],['Stained glass',0,1.75,.83,.01]
  ],
  groups:[
    [0,40,17,32],     // basalt cliff, balustrade, stair terraces
    [1,16,21,238],     // 15 towers per borough, 4 on distant isles
    [2,16,12,75],     // five vaulted spans per viaduct
    [3,12,6,750],     // open lancet balustrades
    [4,4,8,400],      // buttresses and pinnacles on the central keep
    [5,10,2,150,1],   // pennons
    [6,9,8,440],      // cypress and blossoms
    [7,9,12,42,1],    // falls
    [8,224,5,10],     // descending paths
    [9,16,6,160],     // undercroft arcades
    [10,48,10,10],    // lower terraces
    [11,6,7,420],     // hanging gardens
    [12,8,16,54,1],   // embroidered standards
    [13,8,8,140],     // outcrops
    [14,4,8,320],     // columns descending to the belvederes
    [15,36,8,12],     // rose windows
    [16,4,2,80],      // undercroft stained glass
    [17,6,5,960]      // wisteria cascades
  ],
  staticGroups:[0,1,2,3,4,6,7,8,9,10,11,13,14,15,16,17],
  labels:['Citadel','Viaduct'],
  parts:`
int part(int g,int i){
    if(g==16)return 1000+i/8;
    if(g==17)return 1000+i/96;
    if(g==9)return 1000+i/16;
    if(g==12)return 2000+i/6;
    if(g==13)return 1000+i/14;
    if(g==14)return 1000+i/32;
    if(g==15)return 1000;
    if(g==2 || g==3)return 2000+i/(g==2?5:50);
    if(g==1 || g==5)return 1000+(i<150?i/15:10+(i-150)/4);
    if(g==4)return 1000+i/40;
    if(g==6)return 1000+i/44;
    if(g==7)return 1000+i%10;
    if(g==11)return 1000+i/42;
    return 1000+i;
}
`,
  common:`
vec2 circle(float a){return vec2(cos(a),sin(a));}
vec3 raised(vec2 xz,float y){return vec3(xz.x,y,xz.y);}
int borough(int i){return i<150?i/15:10+(i-150)/4;}
bool copper(int k){return k%5==3 || k%5==2;}
float rnd(int i){return hash(float(i)+13.17*uSeed);}

// x, deck altitude, z and radius of each island.
vec4 isle(int k){
    const vec4 sites[10]=vec4[10](
        vec4(4,25,4,12),vec4(-15,24,-37,6),vec4(23,24,-16,6),
        vec4(-29,28,-5,8),vec4(37,32,28,8),vec4(-16,26,36,10),
        vec4(46,29,1,6),vec4(-46,23,-36,9),vec4(28,25,-47,7),
        vec4(-50,31,24,7));
    vec4 p;
    if(k<10)p=sites[k];
    else {
        vec2 xz=circle(float(k)*2.40)*(70.+2.7*float(k-10));
        p=vec4(raised(xz,20.+17.*rnd(k+50)),3.+9.*rnd(k));
    }
    p.xz*=uP[3];
    return p;
}
`,
  vertex:`
// The first keep is an octagonal crown with four engaged turrets.
// Smaller towers retreat down the front terraces to the bridges.
vec4 tower(int id,out float wall,out float roof){
    int k=borough(id);
    int i=id<150?id%15:(id-150)%4;
    vec4 base=isle(k);
    vec2 p=vec2(0,.14);
    float r=.275,y=.19,h=1.44;
    float variation=k==0?1.:.62+.61*rnd(k+87);
    if(i>0 && i<5){
        p+=.249*circle(.7854+float(i)*PI*.5);
        r=.087;h=1.24+.28*rnd(id+52);
    }
    if(i>=5 && i<11){
        float a=float(i-5)*PI/3.;
        p=vec2(0,.045)+circle(a)*vec2(.53,.54);
        r=.133+.078*rnd(id);
        y=.11;h=.7+.47*rnd(id+63)+.38*p.y;
    }
    if(i>=11){
        p=.72*circle(PI*(float(i-11)-1.5)*.214-PI*.5);
        r=.092;y=.037;h=.38+.27*rnd(id+72);
    }
    if(k==4)variation*=1.24;
    if(i==0&&copper(k))r*=1.27;
    wall=h*base.w*variation*uP[4];
    roof=r*(copper(k)?1.73:2.87+1.64*rnd(id+253))*base.w;
    return vec4(base.xyz+raised(p,y)*base.w,r*base.w);
}
vec3 viaduct(int i,float t,out vec3 across,out float span){
    const ivec2 joins[15]=ivec2[15](
        ivec2(0,1),ivec2(0,2),ivec2(0,3),ivec2(0,4),ivec2(0,5),
        ivec2(1,3),ivec2(3,5),ivec2(4,5),ivec2(2,6),ivec2(4,6),
        ivec2(1,7),ivec2(2,8),ivec2(3,9),ivec2(5,9),ivec2(3,7));
    vec4 a=isle(joins[i].x),b=isle(joins[i].y);
    vec2 dir=normalize(b.xz-a.xz);
    a.xz+=.93*dir*a.w;b.xz-=.93*dir*b.w;
    span=distance(a.xz,b.xz)*.2;
    across=vec3(-dir.y,0,dir.x);
    return mix(a.xyz,b.xyz,t)+across*(i==0?1.5:0.)*sin(t*PI);
}
vec3 model(int g,int i,vec2 uv,out vec3 data){
    float s=uv.x,t=uv.y;
    vec2 ray=circle(TAU*s+PI*.125);
    data=vec3(0);
    if(g==0){
        vec4 q=isle(i);
        const vec2 profile[18]=vec2[18](
            vec2(.0,-1.43),vec2(.43,-1.),vec2(.66,-.82),vec2(.73,-.52),
            vec2(.94,-.32),vec2(.98,-.086),vec2(.98,-.08),vec2(1.02,-.06),
            vec2(1.03,0),vec2(.832,0),vec2(.816,.05),vec2(.722,.05),
            vec2(.7,.112),vec2(.493,.112),vec2(.48,.193),vec2(.49,.196),
            vec2(.49,.213),vec2(0,.213));
        int j=int(round(17.*t));
        vec2 p=profile[j];
        if(j>0&&j<5){
            p.x+=.095*(2.*noise(ray*9.+float(i)+t*3.)-1.);
            p.y-=.35*(noise(ray*12.+float(i))-.4);
        }
        return q.xyz+q.w*raised(p.x*ray,p.y);
    }
    if(g==1||g==4||g==5||g==15){
        int id=g==15?0:g==4?(i/40)*15+(i/8)%5:i;
        float h,z;
        vec4 q=tower(id,h,z);
        float r=q.w;
        if(g==15){
            // Three concentric carved archivolts on each side of the keep.
            vec2 frame=circle(TAU*t);
            float band=float(i%3)*.031;
            vec2 p=(.309+band+.022*frame.x)*circle(TAU*s)*r;
            vec3 offset=vec3(p,0.);
            offset.xz=rot(.5*PI*float(i/3))*vec2(p.x,r*(.889+band+.035*frame.y));
            return offset+q.xyz+vec3(0,h*.732,0);
        }
        if(g==5){
            // Reserve standards for the main keep and outer towers.
            if(i%15!=0 && (i%15<5 || i%15>11))return q.xyz;
            float wave=sin(11.*s-uTime*uP[2]*3.+float(i));
            return q.xyz+vec3(1.88*s*r,h+z+r*(.07+.32*t*(1.-s)+.063*wave*s),wave*s*r*.16);
        }
        if(g==4){
            vec2 corner=circle(float(i)*PI*.25+PI*.125);
            const vec2 fin[9]=vec2[9](vec2(.16,0),vec2(.12,.56),vec2(.085,.57),
                vec2(.085,.9),vec2(.139,.94),vec2(.114,1.),vec2(.1,1.063),
                vec2(.123,1.067),vec2(0.,1.23));
            vec2 p=fin[int(round(t*8.))];
            return q.xyz+raised(r*(corner+p.x*rot(float(i)*PI*.25)*ray),p.y*h);
        }
        // Plinth, piano nobile, machicolation, flared roof and gilt finial.
        vec2 profile[22]=vec2[22](
            vec2(1.1,-.28*r),vec2(1.,h*.09),vec2(.974,h*.46),vec2(1.04,h*.47),
            vec2(1.042,h*.487),vec2(.945,h*.49),vec2(.94,h*.878),vec2(1.046,h*.909),
            vec2(1.08,h*.925),vec2(1.07,h*.973),vec2(1.2,h),vec2(1.19,h+.015*z),
            vec2(.87,h+.135*z),vec2(.54,h+.38*z),vec2(.14,h+.79*z),vec2(.057,h+.92*z),
            vec2(.123,h+.962*z),vec2(.06,h+z),vec2(.023,h+z),
            vec2(.023,h+z+.42*r),vec2(.066,h+z+.47*r),vec2(0.,h+z+.65*r));
        int j=int(round(21.*t));
        vec2 p=profile[j];
        bool dome=copper(borough(id));
        if(dome && j>=12 && j<=15){
            vec2 bulb[4]=vec2[4](vec2(1.17,.19),vec2(1.01,.43),
                                  vec2(.69,.627),vec2(.114,.798));
            p=bulb[j-12];p.y=h+z*p.y;
        }
        // Faceted walls transition to ribbed, rounder domes.
        if(int(round(16.*s))%2==1 && (j<11||!dome))p.x*=.92388;
        data=vec3(r,p.y,h);
        return q.xyz+raised(ray*r*p.x,p.y);
    }
    if(g==12){
        vec3 side;float span;
        vec3 at=viaduct(i/6,.2*float(1+(i%6)/2),side,span);
        side*=i%2==0?1.:-1.;
        vec3 along=vec3(-side.z,0,side.x);
        float fall=t*(1.-.116*abs(2.*s-1.));
        float phase=10.*s-7.*fall+.42*at.x-uTime*uP[2]*2.33;
        float w=.192*span;
        at.y+=.874-span*(.314+1.69*uP[5])*fall;
        return at+side*(1.17+w*(.188+.138*sin(phase))*sqrt(fall))
                 +along*(s-.5+.339*t*t*sin(phase*.4))*w;
    }
    if(g==2||g==3){
        vec3 side; float span;
        float u=g==2?(float(i%5)+s)/5.:(float(i%25)+s)/25.;
        vec3 path=viaduct(i/(g==2?5:50),u,side,span);
        if(g==3){
            // Stone copings above the rows of open, cusped lancets.
            float x=abs(2.*s-1.);
            float y=sqrt(max(0.,1.-pow(.42+.734*x,2.)));
            y=.155+.681*y-.077*max(0.,1.-abs(x-.5)*8.);
            vec2 section[7]=vec2[7](vec2(-.081,y),vec2(-.076,.821),
                vec2(-.138,.9),vec2(.138,.9),vec2(.076,.821),
                vec2(.081,y),vec2(-.081,y));
            vec2 p=section[int(round(t*6.))];
            data=vec3(p.y-y,0,p.y);
            return path+side*((i%50<25?-1.:1.)+p.x)+vec3(0,p.y,0);
        }
        // Each half-arch draws one side of a pointed vault.
        float d=abs(2.*s-1.);
        float arch=sqrt(max(0.,1.-pow(.45+.57*d,2.)));
        float dep=-.54-span*uP[5]*(.93-arch+max(d-.92,0.)*7.);
        float pier=mix(1.1,.123,smoothstep(.838,1.,d));
        vec2 section[13]=vec2[13](vec2(-pier,dep),vec2(-1.1,-.17),vec2(-1.18,-.12),
            vec2(-1.112,.163),vec2(-.898,.163),vec2(-.91,.01),vec2(.91,.01),
            vec2(.898,.163),vec2(1.112,.163),vec2(1.18,-.12),vec2(1.1,-.17),
            vec2(pier,dep),vec2(-pier,dep));
        vec2 p=section[int(round(t*12.))];
        data=vec3(p.y-dep,p.x,p.y);
        return path+side*p.x+vec3(0,p.y,0);
    }
    if(g==6||g==11){
        vec4 q=isle(i/(g==6?44:42));
        float a=float(i)*2.4;
        float shape=pow(max(.0,sin(t*PI)),.52)*(.65+.53*noise(ray*3.+t*16.+a));
        float r=(i%4==2?.08:.034)*shape;
        vec2 p=circle(a)*(.783+.093*rnd(i));
        float y=.017+t*(.17+.34*rnd(i+414));
        if(g==11){
            p=circle(a)*(1.+.025*sin(t*5.+a));
            y=mix(-.12-.49*rnd(i+515),.08,t);
            r=.049*shape*t;
        }
        data=raised(ray,2.*t-1.);
        return q.xyz+q.w*raised(p+r*ray,y);
    }
    if(g==7){
        vec4 q=isle(i%10);
        vec2 at=circle(float(i)*1.39+(i==30?.225:0.));
        vec2 p=at*(.975+.19*sqrt(t))+.022*ray*(.75+t);
        return q.xyz+q.w*raised(p,-.023-2.5*t);
    }
    if(g==13){
        vec4 q=isle(i/14);
        float radius=.51*rnd(i+27);
        vec2 at=radius*circle(float(i)*2.40);
        float r=.085+.073*rnd(i+499);
        vec2 extent=ray*r*(.7+.58*noise(ray*3.+t*2.+float(i)))*sqrt(1.-t);
        return q.xyz+q.w*raised(at+extent,-.81-(.83+.58*rnd(i)-.64*radius)*t);
    }
    if(g==8||g==14){
        vec4 q=isle(g==8?i:i/32);
        if(g==14){
            float u=float(1+i%32)/44.;
            float r=1.107-.68*pow(u,1.6);
            float bottom=-1.12*u;
            const vec2 pilaster[9]=vec2[9](vec2(.021,0),vec2(.023,.2),
                vec2(.013,.24),vec2(.014,.87),vec2(.018,.94),
                vec2(.022,.967),vec2(.023,1),vec2(.014,1.04),vec2(0,1.22));
            vec2 p=pilaster[int(round(8.*t))];
            vec2 pos=r*circle(-PI+u*TAU)+ray*p.x;
            return q.xyz+q.w*raised(pos,bottom+p.y*.23);
        }
        // Two cross sections per tread. Duplicate the outer edge at the
        // next elevation to form the riser, keeping the guardrail smooth.
        float k=round(224.*s);
        s=ceil(k*.5)/112.;
        float descent=t<.24?floor(k*.5)/112.:s;
        vec2 dir=circle(-PI+s*TAU);
        const vec2 stepper[6]=vec2[6](vec2(-.16,0),vec2(.072,0),vec2(.072,.055),
            vec2(.085,.055),vec2(.08,-.033),vec2(-.16,-.033));
        vec2 p=stepper[int(round(5.*t))];
        return q.xyz+q.w*raised(dir*(1.067-.68*pow(s,1.6)+p.x),-1.12*descent+p.y);
    }
    if(g==16){
        vec4 q=isle(i/8);
        vec2 pos=circle(TAU*(2.*float(i%8)+s)/16.);
        return q.xyz+q.w*raised(pos*.724,-1.145+t*.35);
    }
    if(g==17){
        // Pendulous clusters spill over the gallery coping.
        vec4 q=isle(i/96);
        float x=rnd(i)-.5,y=rnd(13+i);
        float a=(TAU*float((i/12)%8)+x*1.96)/8.+.09;
        float h=-(.12+.275*y)*t;
        vec2 pos=(.834+.016*y+.014*sin(TAU*t+a))*circle(a);
        float spread=.039*pow(max(sin(t*PI),0.),.58)*(1.25-t)*(.79+.35*rnd(i+58));
        pos+=spread*ray*(.84+.44*noise(ray*8.+t*17.));
        return q.xyz+q.w*raised(pos,-1.04+h);
    }
    // Each great isle opens onto an arcaded terrace below the cloud line.
    vec4 q=isle(g==9?i/16:i);
    if(g==9){
        float x=abs(2.*s-1.);
        float top=sqrt(max(0.,1.-pow(.33+.76*x,2.)));
        float y=mix(-1.17,-.961,smoothstep(.0,.26,top))+.141*top;
        vec2 profile[7]=vec2[7](vec2(.772,y),vec2(.763,-.785),
            vec2(.8,-.75),vec2(.788,-.71),vec2(.521,-.698),
            vec2(.681,y),vec2(.772,y));
        vec2 p=profile[int(round(6.*t))];
        data=vec3(p.y-y,x,p.y);
        return q.xyz+q.w*raised(p.x*circle(TAU*(float(i%16)+s)/16.),p.y);
    }
    const vec2 gallery[11]=vec2[11](vec2(.25,-1.144),vec2(.806,-1.144),
        vec2(.806,-1.082),vec2(.836,-1.082),vec2(.842,-1.168),vec2(.782,-1.178),
        vec2(.764,-1.221),vec2(.699,-1.228),vec2(.71,-1.242),
        vec2(.38,-1.34),vec2(.18,-1.31));
    vec2 p=gallery[int(round(10.*t))];
    return q.xyz+q.w*raised(ray*p.x,p.y);
}
`,
  sky:`
float mist(vec3 p){return textureLod(engNoise,(p+.5)/32.,0.).r;}
float volumeCover;
float cloud(vec3 a){
    return mist(a)+.48*mist(2.63*a)+.23*mist(5.84*a);
}
vec3 horizon(vec3 r){return mix(vec3(.71,.81,.945),vec3(1.18,.908,.69),pow(.51+.48*dot(r,uSun),3.));}

// Integrate only the section of the eye ray inside the cloud layer and
// before its first solid surface. A smooth band with an advected boundary
// works equally well from the valley floor and from above the roofs.
vec3 weather(vec3 c,vec3 r,float farT){
    float level=uP[0]+uP[1]*sin(.31*uTime);
    const float halfBand=8.;
    float slope=abs(r.y)<.0001?.0001:r.y;
    vec2 t=(level-uEye.y+vec2(-halfBand,halfBand))/slope;
    float start=max(0.,min(t.x,t.y)),end=min(farT,max(t.x,t.y));
    volumeCover=0.;
    if(end<=start || uFog<=0.)return c;
    vec3 wind=vec3(-uTime*uP[2]*.87,-level,18.+uSeed);
    // Keep the same samples on both sides of a silhouette. Shorter strides
    // near the camera keep the cloud breaks intact when flying into the bank.
    float stepScale=clamp((max(t.x,t.y)-start)/20.,.61,2.78);
    float jitter=.18+.64*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    float s=start;
    vec3 color=vec3(0);
    float through=1.;
    for(int j=0;j<21;j++){
        if(s>=end||through<.008)break;
        float spacing=min(end-s,stepScale*(.61+.041*float(j)));
        vec3 p=uEye+wind+r*(s+spacing*jitter);
        s+=spacing;
        vec3 a=p*vec3(.108,.147,.108);
        float shape=cloud(a)+.107*mist(a*12.26);
        float y=p.y/halfBand;
        float density=shape-.704-y*y;
        if(density<=0.)continue;
        vec3 light=uSun*vec3(.88,1.17,.88);
        float near=cloud(a+light*.136)-.654-pow(abs(y+.065),2.);
        float far=mist(a+light*.53)-.22-pow(abs(y+.25),2.);
        float beam=exp(-max(far,0.)*4.-max(near,0.)*2.);
        float feather=clamp(.33+2.3*(density-near),0.,1.);
        float glow=.28+.40*beam+.142*y+.235*feather;
        vec3 lit=mix(vec3(.238,.35,.563),vec3(1.14,1.03,.944),glow);
        float absorb=exp(-density*spacing*2.35*uFog);
        color+=through*(1.-absorb)*lit;
        through*=absorb;
    }
    volumeCover=1.-through;
    return mix(color,(1.-through)*horizon(r),1.-exp(-.014*start))+through*c;
}
vec3 sky(vec3 r){
    vec3 air=horizon(r);
    vec3 c=mix(air,vec3(.042,.264,.591),1.-exp(-3.35*abs(r.y)));
    float sun=max(0.,dot(r,uSun));
    float veil=fbm(r.xz*vec2(5.,20.)/(.28+abs(r.y))+.03*uTime*uP[2]);
    c=mix(c,vec3(.96,.924,.89),smoothstep(.43,.9,veil)*.209);
    // Distant cumulus banks beyond the outer islands.
    vec3 p=r*4.5+vec3(-.018*uTime*uP[2],2.9,.21);
    float tall=1.-smoothstep(-.12,.59,abs(r.y));
    float peaks=cloud(p)+.12*mist(p*12.)+.057*mist(p*31.);
    float near=cloud(p+uSun*.108);
    float edge=peaks+1.145*tall-1.626;
    vec3 peaksLit=mix(vec3(.643,.724,.85),vec3(1.22,1.03,.886),
        clamp(.42+1.83*(peaks-near)-.76*edge+.23*r.y,0.,1.));
    c=mix(c,peaksLit,smoothstep(.0,.093,edge)*.885);
    c+=vec3(1.,.67,.29)*(.48*pow(sun,10.)+1.2*pow(sun,230.));
    c+=smoothstep(.99969,.99982,sun);
    // Pale, gibbous day moon.
    vec3 m=normalize(vec3(-.32,.306,1.));
    vec3 off=(r-m)/.076;
    float d=dot(off,off);
    if(d<1.)c+=.31*max(0.,dot(off-m*sqrt(1.-d),uSun))*(.8+.28*fbm(r.xy*81.));
    return weather(c,r,320.);
}
`,
  fragment:`
const vec3 gold=vec3(.84,.546,.227);
const vec3 slate=vec3(.113,.271,.43);
float border(float x,float limit,float footprint){
    return 1.-smoothstep(limit,limit+max(.0001,footprint),x);
}
vec3 masonry(vec3 p,vec3 n){
    vec2 q=abs(n.y)>.6?p.xz:vec2(dot(p.xz,vec2(-n.z,n.x)),p.y);
    q*=vec2(2.,4.);
    q.x+=floor(q.y)*.5;
    vec2 f=abs(fract(q)-.5);
    float tile=smoothstep(.485,.499,max(f.x,f.y));
    float value=.106*(engHash(floor(q))-.5)-.14*tile;
    // Project pixel size onto the masonry without differentiating the normal.
    vec3 dp=fwidth(p);
    vec2 size=abs(n.y)>.6?dp.xz:vec2(dot(dp.xz,abs(n.zx)),dp.y);
    float detail=1.-smoothstep(.4,1.,max(4.*size.y,2.*size.x));
    return vec3(.908,.818,.704)*(.88+.19*grain3(p*1.8)+value*detail);
}
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float vis){
    vec3 color=masonry(p,n),glow=vec3(0);
    float t=uv.y,metal=.02;
    if(g==0||g==13){
        if(g==13)t=.1;
        float layer=grain3(vec3(p.x*1.4,p.y*.18,p.z*1.4))+.32*grain3(p*7.);
        float grit=grain3(p*3.),grass=grain3(p);
        if(t<6./17.)color=vec3(.486,.443,.414)*(.41+.92*layer+.29*grit);
        if(t>=8./17.&&t<9./17.)color=mix(color,vec3(.268,.354,.149),.8*grass);
        if(t>7./17.&&t<7.22/17.)color=gold;
    }
    if(g==1){
        float j=t*21.;
        float u=fract(8.*uv.x);
        float x=abs(u-.5);
        float y=data.y/data.z;
        // Compute all derivatives, including implicit texture LOD, while
        // the four pixel lanes still agree on the draw group.
        float floorY=y>.5?.564:.114;
        float w=(y-floorY)*3.43;
        float taper=max(0.,(w-.73)/.27);
        float panel=x+.262*taper*taper;
        float cut=max(max(panel-.265,-w),w-1.);
        float carving=fwidth(abs(cut-.039)),mullion=fwidth(x);
        float lower=fwidth(abs(w-.35)),upper=fwidth(abs(w-.7));
        float glass=grain3(p*9.),tile=grain3(p*3.);
        float leadWidth=.55*max(.718*8.*fwidth(uv.x),fwidth(data.y)/data.x);
        bool verdigris=copper(borough(i));
        if(verdigris)color*=vec3(.98,.872,.78);
        if(j>=10.){
            float rows=smoothstep(.875,.98,fract(data.y*6.));
            color=(verdigris?vec3(.182,.513,.445):slate)*(.76+.49*tile-.15*rows);
            if(verdigris && x<.015)color=gold;
            if(j<11.||j>=15.||x>.486)color=gold;
            metal=.6;
        }else{
            // Two stories of carved lancets, mullions and an upper frieze.
            if((j>2.9&&j<3.45)||(j>7.6&&j<7.8))color=gold;
            if(j>8.&&j<9.){
                if(fract(u*3.)<.46)color*=.39;
            }
            if(cut<.067){
                float frame=border(abs(cut-.039),.018,carving);
                color*=.644+.54*frame;
                if(cut<0.){
                    float lit=step(.54,rnd(i*42+int(floor(uv.x*8.))+int(floorY*20.)));
                    float bars=max(border(x,.012,mullion),border(abs(w-.35),.009,lower));
                    bars=max(bars,border(abs(w-.7),.009,upper));
                    color=mix(slate*.63,gold*.88,bars);
                    glow=vec3(1.34,.688,.173)*lit*(1.-bars)*uP[6]*(.74+.67*glass);
                }
            }
            if(j<1.)color*=.78;
            if(i==0&&mod(floor(8.*uv.x),2.)==1.&&j>=5.&&j<6.){
                vec2 rose=vec2((u-.5)*.718,(y-.732)*data.z/data.x);
                float radius=length(rose);
                if(radius<.32){
                    float spoke=radius<1e-6?0.:atan(rose.y,rose.x)*6.;
                    float flower=.205+.058*cos(2.*spoke);
                    float edge=min(abs(flower-radius),abs(radius-.082));
                    if(radius>.082)edge=min(edge,abs(cos(spoke))*radius*.23);
                    float lead=border(edge,.004,leadWidth);
                    glow=mix(vec3(.91,.43,.29),vec3(1.56,1.08,.53),smoothstep(.018,.13,edge))*(1.-lead)*uP[6];
                    color=mix(slate,gold,lead);
                }
            }
        }
    }
    if(g==2){
        if(data.x<.12||abs(data.z+.15)<.042||data.z>.152)color=mix(color,gold,.59);
        float band=abs(data.y),margin=abs(band-.68);
        float motif=abs(abs(uv.x-.5)*6.+band-.31);
        float inlay=max(border(margin,.017,fwidth(margin)),border(motif,.05,fwidth(motif)));
        if(band<.91&&data.z>=0.)color=mix(color*.78,slate,inlay);
    }
    if(g==3){
        if(data.z>.828)color=slate+vec3(.12,.1,.02);
        if(abs(data.z-.86)<.011||abs(data.x-.044)<.013)color=gold;
    }
    if(g==4&&t>.862){color=gold;metal=.75;}
    if(g==5){
        color=vec3(.73,.098,.115);
        if(t<.06||t>.94||abs(uv.x-.11)*4.+abs(t-.5)<.30)color=gold;
        glow=color*.17;
    }
    if(g==6||g==11){
        float a=grain3(p*9.);
        color=mix(vec3(.067,.212,.16),vec3(.56,.592,.188),a);
        if(i%9==2)color=mix(color,vec3(.983,.526,.43),smoothstep(.31,.6,t));
        color*=.59+.68*grain3(p*32.);
    }
    if(g==7){
        float f=grain3(vec3(p.x*30.,p.y*1.1+uTime*6.,p.z*30.));
        if(f<t*t+.06)discard;
        color=vec3(.77,.897,1.)*(.48+.93*f);
        glow=color*(.345+.24*pow(1.-abs(dot(n,v)),2.));metal=.43;
    }
    if(g==8){
        if(t<.2)color*=.74+.26*smoothstep(.07,.19,fract(112.*uv.x));
        if(t>.4&&t<.6)color=gold;
    }
    if(g==9){
        float reveal=abs(data.x-.036);
        if(t>.19&&t<.32)color*=.78;
        if(abs(t-.34)<.015||reveal<.005)color=gold;
        if(reveal<.017)color*=.85;
        if(data.y>.77)color*=.82+.26*abs(cos(data.y*49.));
    }
    if(g==10){
        float z=fract(84.*uv.x);
        if(t>.31&&t<.399){
            float emblem=abs(z-.5)+abs(t-.351)*16.;
            color=mix(color,gold,1.-smoothstep(.04,.09,abs(emblem-.44)));
            if(emblem<.178)color=slate;
        }
        if(t>.41&&t<.57)color=slate;
        if(t>.8)color*=.67+.33*pow(abs(cos(PI*16.*uv.x)),6.);
        if(abs(t-.265)<.012||abs(t-.65)<.028)color=gold;
    }
    if(g==12){
        float w=abs(uv.x-.5);
        color=vec3(.644,.067,.121);
        float motif=abs(w+5.4*abs(t-.59)-.262);
        if(w>.446||abs(w-.399)<.009||t>.978||motif<.045)color=gold;
        glow=color*.266;
    }
    if(g==14&&t>.65)color=gold;
    if(g==15&&i%3!=1){color=gold;metal=.51;}
    if(g==16){
        // A leaded rosette over three lancets.
        float x=uv.x-.5;
        vec2 petal=vec2(x,(t-.647)*1.21);
        float r=length(petal);
        float glass=mix(.6,.99,grain3(p*7.));
        vec3 dye;
        float line;
        if(r<.239){
            vec2 q=abs(petal);
            float quatrefoil=length(vec2(max(q.x,q.y)-.091,min(q.x,q.y)))-.106;
            line=min(abs(quatrefoil),min(abs(q.x+q.y-.067),abs(r-.228)));
            dye=quatrefoil>0.?vec3(1.32,.766,.35):vec3(.72,.087,.135);
            if(q.x+q.y<.067)dye=vec3(1.73,1.03,.64);
        }else{
            vec2 tile=p.xy*3.+p.zy*2.;
            vec2 f=abs(fract(rot(.68)*tile)-.5);
            float bar=abs(fract(5.*x)-.5);
            line=min(bar*.2,min(abs(r-.242),.013+.21*(.5-max(f.x,f.y))));
            dye=abs(x)<.096?vec3(.69,.431,.683):vec3(.229,.56,.76);
        }
        float pane=smoothstep(.003,.013,line);
        glow=uP[6]*pane*glass*dye;
        color=mix(gold,slate*.45,pane);
    }
    if(g==17){
        float floret=grain3(p*17.);
        color=mix(vec3(.13,.208,.111),vec3(.504,.619,.301),floret);
        if(i%3!=0&&t>.17){
            color=mix(vec3(.449,.191,.383),vec3(1.16,.76,.887),floret);
            glow=color*(.22+.17*t);
        }
    }
    float lambert=max(0.,dot(uSun,n))*vis;
    vec3 ambient=vec3(.355,.466,.63)*(.91+.27*n.y);
    vec3 lit=color*(ambient+vec3(1.014,.72,.427)*lambert)+glow;
    float sheen=pow(max(0.,dot(normalize(uSun+v),n)),46.);
    lit+=metal*vis*sheen*vec3(1.57,1.23,.715);
    if(g==9||g==10)lit+=color*(.178-.22*n.y)*vec3(.961,.721,.529);
    float dist=length(p-uEye);
    lit=mix(lit,horizon(-v),1.-exp(-.00145*uFog*pow(dist,1.31)));
    vec3 finalColor=weather(lit,-v,dist);
    engVeil=smoothstep(.4,.99,volumeCover)*(1.-engClay);
    return finalColor;
}
`
}

// Lantern Quay — the islands and their bathhouses share a 17 metre grid.
export default {
  id:'ember', name:'Lantern Quay',
  camera:[-1.15,4.7,-24,3,3,60],
  views:[[10,2,-1, -36,20,74], [24,23,-27,-32,-23,60]],
  sun:[-.42,.75,-.55], shadow:56, water:true,
  params:[
    ['Storey height',2.2,3.7,2.85,.01],
    ['Eave curl',0,.85,.48,.01],
    ['Bridge rise',.4,3.2,1.65,.01],
    ['Lantern size',.45,1.6,1,.01],
    ['Ripple strength',0,2,1,.01],
    ['Window light',.2,1.5,1,.01],
  ],
  groups:[
    [0,32,13,250], // stacked bathhouse profiles
    [1,4,4,49], // island plinths
    [2,40,4,55], [3,4,5,374], // bridge decks, rails and posts
    [4,20,4,46,1], [5,12,12,936,1], // wires and lanterns
    [6,24,4,24], // boats
    [7,768,2,2,1], // distant ridges
    [8,1,1,1,3],
    [9,16,40,1], [10,8,20,2], [11,4,10,196], [12,4,2,92],

  ],
  common:`
float roll(int i){return hash(float(i)+uSeed*13.0);}
vec3 night=vec3(.035,.085,.14);
vec3 jade=vec3(.045,.34,.36);
vec3 scarlet=vec3(.71,.105,.065);
vec3 brass=vec3(1.,.63,.23);
vec3 ink=vec3(.075,.033,.065);
`,
  vertex:`
// CCW perimeter around a unit square; one side per quarter.
vec2 rim(float u) {
    float a=4.*u;
    return vec2(clamp(2.-2.*abs(a-1.5),-1.,1.),
                clamp(2.-2.*abs(a-2.5),-1.,1.));
}
vec2 site(int k) { return vec2(k%7-3,k/7-3)*17.+vec2(0,8); }
vec3 lift(vec2 p,float h){return vec3(p.x,h,p.y);}
bool plaza(int k){return k==10 || k==17;}
vec3 tower(int i,vec2 uv,out vec3 data) {
    int k=i/5, f=i%5;
    data=vec3(0);
    bool hero=k==24, porch=k==49;
    int stories=hero?5:porch?2:2+int(roll(k+83)*3.);
    if(plaza(k)||f>=stories) return vec3(0);
    bool top=f==stories-1;
    vec2 origin=porch?vec2(0,2.1):site(k);
    vec2 size=hero?vec2(7.,5.4):porch?vec2(2.15,1.2):vec2(4.1+roll(k),4.3+roll(k+99));
    if(hero) size*=1.-.115*float(f)-.14*step(3.,float(f));
    else size*=1.-.10*float(f);
    float h=uP[0]*(hero?1.:porch?.78:mix(.79,1.05,roll(k+18)));
    vec2 edge=rim(uv.x);
    float curl=pow(abs(edge.x*edge.y),5.)*uP[1]*(porch?.6:1.);
    int j=int(round(uv.y*13.));
    // Ground, timber frame, layered soffit, gilt fascia, concave hip, ridge.
    vec2 r=size;
    float y=0.;
    if(j==0) r=vec2(0);
    if(j==1||j==2) {r+=.22;y=j==1?0.:.14;}
    if(j==3) y=.14;
    if(j==4) y=.73*h;
    if(j==5) {r+=.40; y=.76*h;}
    if(j==6||j==7) {r+=1.; y=.775*h+curl+(j==7?.14:0.);}
    if(j==8) {r+=.48; y=.84*h+.13+curl*.48;}
    if(j==9) {r-=.28; y=.96*h+curl*.09;}
    vec2 crest=top?vec2(size.x*.56,.085):size*.65;
    if(porch&&top) crest=vec2(.09,size.y*.81);
    float peak=top?1.42*h:1.02*h;
    if(j>=10){
        r=crest;
        y=peak;
        if(j>=11)r+=.09;
        if(j>=12)y+=.19;
        if(j==13)r=vec2(0);
    }
    data=vec3(size,h);
    return lift(origin+r*edge,1.+h*float(f)+y);
}
vec3 span(int k,float t,float across,float y) {
    float len=k==0?10.:2.;
    vec2 mid=vec2(0,-9);
    if(k>0){
        int row=(k-1)/2;
        mid=vec2((k%2==0?1.:-1.)*(row==2?25.5:8.5),float(row-2)*17.+25.);
        if(row==0) mid.x*=3.;
    }
    float rise=uP[2]*(1.-t*t)*(k==0?1.:.22);
    return lift(mid+vec2(t*len,across),1.+rise+y);
}
vec3 cable(int k,float t){
    float side=k%2==0?-1.:1.;
    if(k<4) {
        float x=mix(k<2?0.:6.,k<2?11.:8.,t);
        float y=mix(k<2?10.:8.,10.,t)-2.6*sin(t*PI);
        return vec3(side*x,y,-28.+31.*t);
    }
    // Cross-street festoons between neighbouring islands.
    int j=k-4;
    vec2 o=site(j/6*7+j%6);
    if(abs(o.x+8.5)<10. && o.y>=-26. && o.y<=8.) return vec3(0,-40,0);
    return lift(o+vec2(17.*t,-6.),6.8+roll(k)*2.-1.75*sin(t*PI));
}
vec3 model(int g,int i,vec2 uv,out vec3 data) {
    data=vec3(0);
    vec2 r=rim(uv.x);
    if(g==0)return tower(i,uv,data);
    if(g==1){
        if(plaza(i))return vec3(0);
        vec2 size=i==24?vec2(8.1,8.):vec2(7.);
        int j=int(round(uv.y*4.));
        if(j<2)size-=.23;
        return lift(site(i)+(j==4?vec2(0):size*r),j==0?-2.:j<3?.80:1.);
    }
    if(g==2){
        vec2 a=rim(uv.y);
        int part=i%5;
        float across=part==0?a.x*1.15:(part%2==1?-1.:1.)+a.x*.07;
        float y=part==0?(a.y-1.)*.27:(part<3?.83:.34)+a.y*.065;
        return span(i/5,2.*uv.x-1.,across,y);
    }
    if(g==3){
        int k=i/34, j=(i%34)/2;
        if(k>0 && j%4!=0)return vec3(0);
        float y=uv.y;
        float w=y<.3?.11:y<.7?.145:y<.9?.086:0.;
        float h=y<.1?-.08:y<.5?.95:y<.7?1.04:y<.9?1.12:1.20;
        return span(k,float(j)/8.-1.,i%2==0?-1.:1.,h)+lift(r*w,0.);
    }
    if(g==4){
        vec2 a=rim(uv.y)*.013;
        return cable(i,uv.x)+(i<4?vec3(a,0):vec3(0,a));
    }
    if(g==5){
        int k=i/16;
        vec3 center;
        float scale=.21+.09*roll(i);
        if(k<46) {
            center=cable(k,(float(i%16)+.52)/16.);
            if(k<4)scale*=1.4;
        } else if(i<756){
            // Paper lamps on each floor of the central bathhouse.
            int j=i-736, f=j/4;
            float m=1.-.115*float(f)-.14*step(3.,float(f));
            center=vec3((float(j%4)-1.5)*4.*m,1.+(float(f)+.76)*uP[0],7.55-5.4*m);
        } else {
            float a=roll(i)*TAU;
            center=lift(vec2(cos(a),sin(a))*(24.+47.*roll(i+90)),
                        13.+27.*roll(i+11)+sin(.22*uTime+a));
        }
        int j=int(round(uv.y*12.));
        float y=float(j-6)*.21;
        float w=sqrt(max(.08,1.-1.25*y*y));
        if(j==1||j==11)w=.025;
        if(j==12){y=1.8;w=0.;}
        if(j==0){y=-1.65;w=.055;}
        float a=TAU*uv.x;
        float elong=1.+.36*roll(i+72);
        vec3 l=vec3(cos(a)*w,(y-1.8)*elong,sin(a)*w);
        l.xy=rot(.06*sin(uTime*.85+float(i)))*l.xy;
        return center+l*scale*uP[3];
    }
    if(g==6){
        float a=uv.x*TAU;
        vec2 shape=vec2(.69*cos(a),2.5*sin(a));
        int j=int(round(uv.y*4.));
        shape*=j==0?.75:j==1?1.:j==2?.92:j==3?.82:0.;
        float y=j==0?-.3:j<3?.36+.34*pow(abs(sin(a)),8.):.105;
        vec2 o=vec2((float(i%6)-2.5)*17.,float(i/6)*17.-32.);
        if(i==8||i==9){o.x*=.70;shape=rot(i==8?.59:-.69)*shape;}
        if(i==14||i==15)o.x+=.55*sign(o.x);
        return lift(o+shape,y+.045*sin(uTime+float(i)));
    }
    if(g==7){
        vec2 a=vec2(cos(uv.x*TAU),sin(uv.x*TAU));
        float h=6.+pow(fbm(a*4.7+float(i)*32.),1.7)*38.+2.6*noise(a*111.);
        return lift(a*(93.+float(i)*38.+uv.y*26.),h*uv.y-2.);
    }
    if(g==9){
        float t=uv.y;
        float w=(.085+.23*pow(.5+.5*cos(8.*TAU*t),5.))*(1.-t);
        w+=.235*exp(-280.*pow(abs(t-.19),2.));
        return vec3(cos(TAU*uv.x)*w,1.12+uP[0]*5.42+2.25*t,8.+sin(TAU*uv.x)*w);
    }
    if(g==10){
        float x=(i==0?-4.:4.)+(uv.x-.5)*1.15;
        float wave=sin(uv.x*9.+uv.y*6.-uTime*2.);
        return vec3(x,1.+uP[0]*(1.76-uv.y*1.5),mix(2.27,1.42,smoothstep(0.,.64,uv.y))+.09*wave*uv.y);
    }
    if(g==11){
        int k=i/4, j=int(round(uv.y*10.));
        if(plaza(k))return vec3(0);
        vec2 o=site(k)+vec2(i%2==0?1:-1,i%4<2?1:-1)*(k==24?7.55:6.42);
        float w[11]=float[11](.34,.27,.11,.11,.30,.23,.23,.39,.13,.10,0.);
        float h[11]=float[11](0.,.20,.22,.70,.79,.86,1.32,1.34,1.51,1.60,1.72);
        return lift(o+w[j]*r,1.+h[j]);
    }
    if(g==12){
        vec3 anchor=cable(i/2,float(i%2));
        if(anchor.y<0. || i==2)return vec3(0);
        // Alternate streets meet at shared posts.
        if(i>=8)anchor.z+=.02*float(i%2);
        return lift(anchor.xz+.062*r*(uv.y>.9?0.:1.),uv.y<.1?-1.:anchor.y+.16*uv.y);
    }
    return lift((uv-.5)*650.,0.);
}
`,
  sky:`
const vec3 moonDir=vec3(.257,.426,.868);
// Steam over the two canals. Approximate a ray integral at the nearest
// point in a vertical ellipsoid, clipped to the first opaque surface.
float steam(vec3 d, float limit){
    vec3 axis=vec3(.48,.128,.33), ray=d*axis;
    float total=0.;
    for(int j=0;j<2;j++){
        vec3 center=j==0?vec3(-8.5,6.,4.):vec3(8.6,7.,10.);
        vec3 delta=(uEye-center)*axis;
        float t=clamp(-dot(delta,ray)/dot(ray,ray),0.,limit);
        vec3 p=delta+t*ray;
        if(dot(p,p)>3.)continue;
        vec3 q=vec3(p.x*1.5+float(j)*9.,p.y*4.-.31*uTime,p.z);
        float eddy=grain3(q)+.42*grain3(q*2.71)+.21*grain3(q*5.88);
        p.x+=.66*sin(q.y)*grain3(q*.53);
        float coverage=smoothstep(.38,1.13,eddy);
        total+=exp(-1.67*dot(p,p))*coverage*smoothstep(0.,2.1,limit-t);
    }
    return min(.68,total*.63*uFog);
}
const vec3 vaporLight=vec3(.67,.54,.495);
vec3 sky(vec3 d) {
    float h=max(d.y,0.);
    float md=length(d-moonDir);
    vec3 p=vec3(d.x*3.,d.z*4.,1.)/(h+.21);
    p.x+=.006*uTime;
    float mist=.56*grain3(p)+.26*grain3(p*2.53)+.13*grain3(p*6.72)+.05*grain3(p*19.);
    float cl=smoothstep(.40,.68,mist);
    vec3 blue=vec3(.011,.047,.099)+vec3(.26,.32,.42)*exp(-3.4*h);
    float halo=exp(-7.*md);
    blue+=vec3(.30,.42,.52)*halo;
    vec2 q=d.xz/(1.1+h)*137.;
    float id=hash(dot(floor(q),vec2(431,1)));
    blue+=step(.96,id)*(1.-smoothstep(.015,.148,length(fract(q)-.5)))*.66;
    vec3 cloud=vec3(.065,.141,.205)+vec3(.49,.50,.54)*halo*(1.5-cl);
    blue=mix(blue,cloud,cl*.84);
    blue=mix(blue,vec3(.33,.31,.37),exp(-17.*h));
    float disc=1.-smoothstep(.033,.035,md);
    float maria=grain3(d*97.)*.73+grain3(d*330.)*.27;
    vec3 moonSky=mix(blue+vec3(.56,.50,.40)*exp(-26.*md),
               vec3(1.52,1.44,1.21)*(.70+.38*maria-.17*cl),disc);
    return mix(moonSky,vaporLight,steam(d,210.));
}
`,
  fragment:`
float stripe(float x,float w) {
    float aa=max(.001,fwidth(x));
    float line=1.-smoothstep(w-aa*.5,w+aa*.5,abs(fract(x+.5)-.5));
    return mix(line,2.*w,smoothstep(.29,.75,aa));
}
const vec3 cool=vec3(.70,.85,1.12);
const vec3 warm=vec3(1.,.46,.155);

float sheen(vec3 n,vec3 v,float exponent) {
    return pow(max(0.,dot(reflect(-v,n),moonDir)),exponent);
}
float timber(vec3 p){
    float broad=grain3(p*3.);
    return .57+.39*broad+.34*grain3(p*vec3(39.,2.,39.)+broad*2.);
}

// Each bay is a recessed room. Paper transmits light from a randomized
// point inside, but the mullions and bamboo blinds cast shadows.
vec3 facade(int i,vec2 uv,vec3 size,vec3 p,vec3 n,vec3 v,float lit){
    bool hero=i/5==24||i/5==49;
    bool front=mod(floor(uv.x*4.),2.)<.5;
    float s=fract(uv.x*4.);
    float t=uv.y*13.;
    float width=2.*(front?size.x:size.y);
    float x=s*width;
    float fleck=grain3(p*27.);
    vec3 bronze=vec3(.53,.31,.14)*(.57+.56*fleck)*lit;
    if(t>=7.){
        // Rounded glazed tiles and the occluded overlap between courses.
        float tube=x*5.8;
        float detail=1.-smoothstep(.15,.42,fwidth(tube));
        vec3 axis=front?vec3(1,0,0):vec3(0,0,1);
        vec3 normal=normalize(n+axis*.75*sin(TAU*tube)*detail);
        float course=(t-7.)*3.+max(t-9.,0.)*size.y*2.;
        float occ=(1.-.42*stripe(course,.059))*(1.-.26*stripe(tube,.11));
        float age=.51+.52*grain3(p*2.8)+.27*fleck;
        vec3 tile=vec3(.112,.196,.218)*lit*(.72+.53*max(0.,dot(normal,uSun)));
        tile+=cool*(.45*sheen(normal,v,19.)+.085*pow(1.-abs(dot(normal,v)),3.));
        tile*=age*occ;
        tile+=warm*.14*exp(-4.*abs(t-9.));
        tile+=vec3(.28,.61,.73)*.13*pow(1.-abs(dot(normal,v)),3.);
        if(t>10.||min(s,1.-s)*width<.075)return tile*.46+bronze*.48;
        return tile;
    }
    float bays=2.*floor(width*.32)+1.;
    float bay=s*bays, q=fract(bay), a=abs(q-.5), y=t-3.;
    int cell=i*137+int(floor(bay)+floor(4.*uv.x)*21.);
    float h=roll(cell), k=roll(cell+299);
    float energy=hero?.65+.48*h:smoothstep(.23,.84,h);
    float spill=uP[5]*(hero?.26:.13)+.22*energy*(1.-a);
    vec3 beam=(vec3(.153,.081,.052)*lit+warm*spill*.52)*timber(p);
    if(t<3.)return beam*.57+bronze*.22*step(1.86,t);
    if(t>=6.)return t<6.24?bronze*.74:beam*.46;
    if(t>=4.){
        float joist=stripe(x*4.,.23);
        float seam=1.-.49*stripe(t*3.,.072);
        float bounce=.20+.22*exp(-23.*a*a);
        return beam*(.40+.40*joist)*seam*(1.3-.34*y)+warm*spill*bounce*joist;
    }
    if(a>.414){
        float roundness=sqrt(max(0.,1.-pow((.5-a)*11.5,2.)));
        return mix(beam,vec3(.47,.068,.037)*lit,.48)*(.31+.94*roundness);
    }
    if(y<.15||y>.91)return beam*(.71-.36*stripe(x*6.,.058));
    if(a>.393||abs(y-.15)<.021||abs(y-.91)<.021)return beam*.52;
    // Room depth shifts the lamp behind the fixed lattice as the camera moves.
    float sideView=front?v.x:v.z;
    vec2 delta=vec2(q-.27-.48*k+sideView*.14,y-.22-.48*h+v.y*.11);
    float lamp=1./(1.+14.*dot(delta,delta));
    vec3 flame=mix(vec3(1.,.38,.097),vec3(1.,.74,.40),k);
    vec3 paper=cool*(.063+.069*lit)+flame*energy*uP[5]*(.47+1.31*lamp);
    paper*=.72+.26*grain3(p*4.)+.24*fleck;
    paper*=.63+.37*smoothstep(0.,.07,min(.394-a,min(y-.16,.90-y)));
    if(y>.95-.58*k*k)
        paper*=.67-.30*stripe(y*74.,.17);
    float lattice=max(stripe(bay*8.,.046),stripe(y*10.,.036));
    if(hero&&y>.73)lattice=max(stripe(bay*12.+y*10.,.055),stripe(bay*12.-y*10.,.055));
    if(hero&&k>.59&&y<.71){
        float ring=length(vec2(a,(y-.44)*1.2));
        lattice=max(lattice,1.-smoothstep(.009,.02,abs(ring-.22)));
    } else lattice=max(lattice,stripe(bay+.5,.012));
    return mix(paper,beam*.53,lattice*.94);
}

vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float shadow){
    float dist=length(uEye-p);
    float lit=.45+.61*max(dot(n,uSun),0.)*shadow+.20*n.y;
    vec3 c=ink*.66;
    if(g==0)c=facade(i,uv,data,p,n,v,lit);
    if(g==1){
        vec2 q=abs(n.y)>.6?p.xz:vec2(p.x+p.z,p.y);
        q*=vec2(1.,2.5);q.x+=.5*floor(q.y);
        float grout=max(stripe(q.x,.014),stripe(q.y,.03));
        float grit=.49+.48*noise(floor(q))+.52*grain3(p*28.);
        vec2 offset=abs(p.xz-vec2(i%7-3,i/7-3)*17.-vec2(0,8));
        vec2 lamp=offset-(i==24?7.55:6.42);
        float spill=.57/(1.+dot(lamp,lamp));
        spill+=.22*exp(-abs(max(offset.x,offset.y)-5.))*uP[5];
        c=vec3(.18,.185,.19)*lit+warm*spill;
        c*=grit*(1.-.49*grout)*(.47+.53*smoothstep(.08,.74,p.y+.18*grain3(p*4.)));
        c+=cool*.32*sheen(n,v,36.)*grain3(p*7.);
    }
    if(g==2||g==3){
        bool deck=g==2&&i%5==0;
        bool cap=g==3&&uv.y>.40;
        float wood=timber(g==2?p.yxz:p);
        c=(cap?brass*.64:vec3(.58,.099,.049))*lit*wood;
        c+=warm*.09*wood + cool*(.28*sheen(n,v,17.)+.088*pow(1.-abs(dot(n,v)),4.));
        if(deck&&n.y>.5)c*=.84-.42*stripe(p.x*4.,.037);
        if(deck&&abs(n.y)<.5)c*=.62+.62*stripe(uv.y*8.,.046);
        if(g==3)c*=.58+.42*smoothstep(0.,.09,uv.y);
    }
    if(g==5){
        float t=abs(uv.y-.5);
        float h=roll(i+122);
        float core=exp(-55.*t*t);
        float side=dot(normalize(v.xz+1e-5),vec2(cos(uv.x*TAU),sin(uv.x*TAU)));
        float bulb=core*max(0.,side);
        vec3 dye=h<.19?vec3(1.,.59,.19):vec3(.87,.084,.023);
        c=dye*(.32+1.02*core)+mix(vec3(.96,.58,.11),vec3(.75,.63,.42),h)*bulb*bulb*1.35;
        c*=.75+.42*h+.19*grain3(p*47.);
        c*=1.-.35*stripe(uv.x*12.,.039)-.16*stripe(uv.y*58.,.12);
        if(t>.313)c=t<.337?brass*.52:ink*.54;
        if(uv.y<.083)c=brass*.47;
    }
    if(g==6){
        c=vec3(.22,.116,.073)*(lit+.29)*timber(p.xzy);
        if(uv.y>.25&&uv.y<.5)c+=brass*.12;
        c*=1.-.49*stripe(uv.y<.75?uv.y*19.:p.z*6.,.046);
        c+=cool*.29*sheen(n,v,29.);
    }
    if(g==9)c=brass*(.63*lit+.49*sheen(n,v,11.));
    if(g==10){
        vec2 q=(uv-vec2(.5,.36))*vec2(1.,1.5*uP[0]/1.15);
        float a=length(q);
        float petals=.193+.035*cos(5.*atan(q.y,q.x));
        bool crest=abs(a-.32)<.024 || (a<petals && a>.048);
        bool trim=abs(abs(q.x)-.439)<.013 || abs(uv.y-.924)<.017;
        c=(crest||trim?brass:scarlet)*(.25+lit*.69)*(.77+.32*grain3(p*25.));
    }
    if(g==11){
        c=cool*.17*lit*(.62+.66*grain3(p*26.));
        c+=warm*.28*exp(-12.*abs(uv.y-.55));
        if(uv.y>.50 && uv.y<.60){
            float center=sin(PI*fract(4.*uv.x))*sin(PI*fract(10.*uv.y));
            c=mix(warm+brass*1.31*center,ink,stripe(uv.x*4.,.087));
        }
    }
    if(g==12)c=uv.y>.48?brass*.52:ink;
    if(g==7)c=vec3(.055,.089,.144)*(.67+lit*.53);
    if(g==8){
        vec3 q=vec3(p.x*2.,p.z*4.,uTime*.61);
        vec2 slope=vec2(grain3(q+6.3),grain3(q))-.5;
        slope+=.46*(vec2(grain3(q*2.73),grain3(q*3.17))-.5);
        slope+=.27*(vec2(grain3(q*6.44),grain3(q*7.41))-.5);
        slope*=uP[4]*.15;
        vec3 water=normalize(vec3(slope.x,1.,slope.y));
        vec2 f=normalize(v.xz+1e-5);
        vec2 warp=vec2(dot(slope,vec2(f.y,-f.x))*.23,dot(slope,f)*.94);
        vec3 reflected=reflection(p,warp/(1.+.026*dist));
        float fresnel=pow(1.-clamp(dot(v,water),0.,1.),4.2);
        c=vec3(.022,.055,.073)*(1.-fresnel)+reflected*sqrt(.22+.78*fresnel)*(1.+.28*smoothstep(.51,1.45,reflected.r));
    }
    if(g<=3){
        // Reflected pools from festoons on damp lacquer and wet flagstones.
        float z=clamp(p.z,-27.,3.);
        float side=p.x<0.?-1.:1.;
        vec3 lamp=vec3(side*(z+28.)*.35,5.9+.01*(z+12.)*(z+12.),z);
        vec3 toLight=lamp-p;
        float intensity=min(1.,14./(6.+dot(toLight,toLight)));
        vec3 halfDir=normalize(normalize(toLight)+v);
        float varnish=pow(max(0.,dot(n,halfDir)),26.);
        float litSide=max(0.,dot(normalize(toLight),n));
        c+=vec3(1.,.34,.084)*intensity*(.26*litSide+varnish*1.15);
    }
    // Blue aerial perspective above the warm mist trapped at canal level.
    float low=exp(-.18*max(p.y,0.));
    vec3 mist=vec3(.125,.23,.307)+vec3(.52,.17,.046)*low;
    c=mix(c,mist,1.-exp(-uFog*pow(dist*.012,1.62)*(1.+.47*low)));
    return mix(c,vaporLight,steam(-v,dist));
}
`
}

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
    [0,48,13,250], // stacked bathhouse profiles
    [1,4,4,49], // island plinths
    [2,40,4,55], [3,4,5,374], // bridge decks, rails and posts
    [4,48,4,46,1], [5,12,12,936,1], // wires and lanterns
    [6,24,4,24], // boats
    [7,180,14,2,1], // distant ridges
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
        float scale=.26+.08*roll(i);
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
        vec3 l=vec3(cos(a)*w,y-1.8,sin(a)*w);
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
        float h=pow(fbm(a*9.+float(i)*32.),2.)*65.;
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
vec3 sky(vec3 d) {
    float alt=max(d.y,0.);
    vec3 skyColor=mix(vec3(.54,.28,.24),night,smoothstep(0.,.45,alt));
    float moon=distance(d,normalize(vec3(.29,.48,1.)));
    skyColor+=vec3(.09,.27,.27)*exp(-3.5*moon);
    float cloud=fbm(d.xz*(4./(alt+.18))+vec2(.011*uTime,0));
    float band=smoothstep(.54,.59,cloud)*(1.-smoothstep(.44,.85,alt));
    skyColor=mix(skyColor,vec3(.14,.36,.40),band*.62);
    skyColor+=brass*.13*exp(-180.*abs(cloud-.557));
    vec2 p=d.xz/(1.1+alt)*180.;
    float h=hash(dot(floor(p),vec2(431,1)));
    skyColor+=vec3(1.,.89,.72)*step(.945,h)*(1.-smoothstep(0.,.18,length(fract(p)-.5)));
    skyColor+=brass*(.9*exp(-15.*moon)+.32*exp(-900.*abs(moon-.083)));
    return mix(skyColor,vec3(1.55,1.23,.71),1.-smoothstep(.065,.067,moon));
}
`,
  fragment:`
// A periodic ink line with a subpixel fade for distant architecture.
float stripe(float x,float w) {
    float aa=max(.001,fwidth(x));
    float line=1.-smoothstep(w-aa*.5,w+aa*.5,abs(fract(x+.5)-.5));
    return mix(line,2.*w,smoothstep(.34,.85,aa));
}

vec3 facade(int i,vec2 uv,vec3 size,float lit){
    float side=floor(4.*uv.x);
    float s=fract(uv.x*4.);
    float t=uv.y*13.;
    float width=2.*(mod(side,2.)<.5?size.x:size.y);
    float x=s*width;
    vec3 wood=mix(ink,scarlet*.58,.55)*lit;
    if(t<3.)return t<1.86?wood:brass*.58;
    if(t<4.){
        float bays=2.*floor(width*.32)+1.;
        float bay=s*bays, a=abs(fract(bay)-.5), b=t-3.;
        float h=roll(i*137+int(floor(bay)+side*21.));
        if(a>.43) return a>.485?ink:scarlet*lit*(1.25-a);
        if(a>.405)return brass*.72;
        if(b<.19) return mix(wood,ink,stripe(x*7.,.07));
        if(b>.91) return mix(wood,brass,.7*stripe(bay*6.,.1));
        if(b<.225 || b>.87 || abs(b-.71)<.018 || a>.38)return ink;
        vec3 paper=mix(vec3(1.,.30,.06),vec3(1.,.84,.38),h);
        paper*=uP[5]*(.78+.53*b+.23*h-.32*a);
        if(h<.21 && i/5!=24 && i/5!=49)paper=jade*.66;
        float grid=max(stripe(bay*8.,.046),stripe(b*10.,.04));
        if(b>.73)grid=max(stripe(bay*12.+b*10.,.065),stripe(bay*12.-b*10.,.065));
        if(h>.56 && b<.71){
            float ring=length(vec2(a,(b-.47)*1.2));
            grid=max(grid,1.-smoothstep(.012,.026,abs(ring-.225)));
        } else grid=max(grid,stripe(bay+.5,.017));
        return mix(paper,wood,grid*.89);
    }
    if(t<6.)return mix(wood,vec3(.73,.29,.10),stripe(x*4.,.19))*(1.1-.23*(t-4.));
    if(t<7.)return t<6.44?brass:ink;
    if(t>10.)return t>11.55?brass*.77:ink;
    float row=x*5.;
    vec3 tile=jade*(.86+.23*cos(row*TAU)*(1.-smoothstep(.18,.65,fwidth(row))));
    tile*=1.-.38*max(stripe(row,.11),stripe((t-7.)*4.,.065));
    if(min(s,1.-s)*width<.095)tile=brass*.77;
    return lit*tile;
}

vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float shadow){
    float dist=length(uEye-p);
    float lit=.65+.56*max(dot(n,uSun),0.)*shadow+.15*n.y;
    vec3 c=ink;
    if(g==0)c=facade(i,uv,data,lit);
    if(g==1){
        vec2 q=abs(n.y)>.6?p.xz:vec2(p.x+p.z,p.y);
        q*=vec2(1.,2.5);q.x+=.5*floor(q.y);
        float grout=max(stripe(q.x,.014),stripe(q.y,.03));
        c=mix(vec3(.32,.22,.19)*(.78+.42*noise(floor(q))),ink,grout)*lit;
        if(uv.y>.50 && uv.y<.75)c=brass*.53;
    }
    if(g==2){
        c=scarlet*lit;
        if(i%5==0){
            if(n.y>.6)c*=1.-.60*stripe(p.x*4.,.055);
            else if(stripe(uv.y*8.,.08)>.4)c=brass*.79;
        } else if(n.y>.55)c=ink*2.;
    }
    if(g==3)c=(uv.y>.39?brass:scarlet)*lit;
    if(g==5){
        float t=abs(uv.y-.5);
        float h=roll(i+122);
        c=h<.22?vec3(1.65,1.05,.34):vec3(1.47,.22,.07);
        c+=vec3(.38,.39,.09)*exp(-42.*t*t);
        c*=1.-.59*stripe(uv.x*12.,.041)-.14*stripe(uv.y*31.,.13);
        c*=1.-.85*t;
        if(t>.313)c=t<.334?brass:ink;
        if(uv.y<.083)c=brass;
    }
    if(g==6){
        c=uv.y>.25&&uv.y<.5?brass:vec3(.36,.115,.05);
        c*=lit*(1.-.58*stripe(uv.y<.75?uv.y*19.:p.z*6.,.06));
    }
    if(g==9)c=brass*lit;
    if(g==10){
        vec2 q=(uv-vec2(.5,.36))*vec2(1.,1.5*uP[0]/1.15);
        float a=length(q);
        float petals=.193+.035*cos(5.*atan(q.y,q.x));
        bool crest=abs(a-.32)<.024 || (a<petals && a>.048);
        bool trim=abs(abs(q.x)-.439)<.013 || abs(uv.y-.924)<.017;
        c=(crest||trim?brass*1.48:scarlet)*(.48+lit*.63);
    }
    if(g==11){
        c=mix(ink,jade,.36)*lit;
        if(uv.y>.50 && uv.y<.60)c=mix(brass*1.73,ink,stripe(uv.x*4.,.095));
        if(abs(uv.y-.40)<.018)c=brass*.75;
    }
    if(g==12)c=uv.y>.48?brass:ink;
    if(g==7)c=vec3(.06,.17,.2)*lit;
    if(g==8){
        vec2 q=p.xz;
        float a=noise(q*vec2(.72,3.9)+uTime*.56);
        float b=noise(q*vec2(1.5,8.3)-uTime*.64);
        float wave=a*.74+b*.26;
        vec2 warp=vec2(.014*(b-.5),.085*(wave-.5));
        vec3 refl=reflection(p,warp*uP[4]/(1.+dist*.04));
        c=vec3(.018,.135,.155)*(.54+.8*wave)+refl*(.85-.46*abs(v.y));
        c+=vec3(.13,.39,.34)*smoothstep(.78,.9,wave)*uP[4];
    }
    vec3 mist=mix(vec3(.38,.24,.25),vec3(.105,.21,.28),smoothstep(1.,23.,p.y));
    return mix(c,mist,1.-exp(-uFog*pow(dist*.011,1.65)));
}
`
}

export default {
 id:'reef', name:'Porcelain Sea',
 camera:[0,2.4,-10,0,8,59],
 views:[[-5,3,-1,38,9,66],[12,7,-5,-43,-17,65]],
 sun:[-.56,.87,.42], shadow:32, water:false,
 params:[
  ['Nautilus size',.55,1.25,1,.01],['Vault height',.72,1.34,1,.01],
  ['Coral growth',.25,1.65,1,.01],['Fish size',0,1.6,1,.01],
  ['Glaze pattern',.5,2,1,.05],['Caustics',0,2,1,.05],
 ],
 groups:[
  [0,180,180,1,1], // sand
  [1,224,40,3],[2,104,18,23], // ammonites
  [3,68,32,9], // arches
  [4,5,6,87*31], // five generations of coral
  [5,6,9,930], // pebbles
  [6,16,8,228,1], // fish
  [7,28,3,415], // ruffled cup corals
  [8,2,4,850,1], // plankton
 ],
 common:`
float rnd(int k) { return hash(float(k)+931.*uSeed); }
float sand(vec2 p) {
    return .32*sin(.45*p.x + sin(.38*p.y)) + .19*cos(.62*p.y)
         + smoothstep(12.,32.,length(p))*(6.*noise(p*.11)-1.);
}
vec3 border(int k) {
    vec2 p=vec2((k%2==0?-1.:1.)*(2.+2.9*rnd(k+8)), -5.+7.*rnd(k+9));
    return vec3(p.x,sand(p),p.y);
}
vec3 bed(int k) {
    float a=TAU*rnd(k);
    float r=3.+27.*rnd(k+117);
    vec2 p=r*vec2(cos(a),sin(a));
    // Leave an open channel through the near garden.
    if(p.y<3. && p.y>-13.) p.x+=sign(p.x)*2.3;
    return vec3(p.x,sand(p),p.y);
}
`,
 vertex:`
vec3 model(int g,int i,vec2 uv,out vec3 data) {
    float u=uv.x, v=uv.y;
    vec2 ring=vec2(cos(TAU*v),sin(TAU*v));
    data=vec3(cos(PI*u),sin(PI*u)*ring);
    if(g==0) {
        vec2 p=uv*2.-1.;
        p*=36.+150.*pow(abs(p),vec2(6.));
        return vec3(p.x,sand(p),p.y);
    }
    if(g<=2) {
        float size=5.35, yaw=.16;
        vec3 root=vec3(-.6,0.,5.);
        if(i==1){size=4.2; yaw=-.51; root=vec3(9.,0.,2.);}
        if(i==2){size=3.1; yaw=.46; root=vec3(-7.,0.,-1.5);}
        if(g==2){
            root=bed(i+239);
            size=.7+rnd(i+223)*min(3.4,.16*length(root.xz));
            yaw=rnd(i+24)*TAU;
        }
        // A logarithmic spiral with overlapping whorls.
        float a=(u-1.)*TAU*3.5;
        float r=exp(.156*a);
        vec2 radial=vec2(cos(a-1.43),sin(a-1.43));
        data=vec3(radial*ring.x,ring.y);
        vec3 p=vec3(radial,0.)+.49*data;
        p*=r;
        p.y+=.589;
        if(i%2==1){p.x=-p.x; data.x=-data.x;}
        p.xz=rot(yaw)*p.xz;
        data.xz=rot(yaw)*data.xz;
        return root+uP[0]*size*p;
    }
    if(g==3){
        float a=PI*(1.18*u-.09);
        vec2 radial=vec2(cos(a),sin(a));
        data=vec3(radial*ring.x,ring.y);
        float yaw=.08;
        vec3 root=vec3(0.,0.,3.);
        if(i==1){root=vec3(12.,0.,4.);yaw=.34;}
        if(i==2){root=vec3(-13.,0.,4.);yaw=-.45;}
        if(i>=3){
            yaw=float(i)*TAU/6.;
            root.xz=rot(yaw)*vec2(0.,23.);
        }
        float h=(i==0?9.4:6.+2.*rnd(i))*uP[1];
        float radius=.73+.45*pow(abs(radial.x),6.);
        vec3 p=vec3(radial*vec2(6.6,h),0.)+radius*data;
        p.xz=rot(yaw)*p.xz;
        data.xz=rot(yaw)*data.xz;
        return root+p;
    }
    if(g==4){
        int tree=i/31, node=i%31+1;
        vec3 root=bed(tree+517);
        if(tree>=72) root=border(tree);
        if(tree<4){
            root.xz=vec2(tree%2==1?3.6:-3.5, tree<2?-3.:1.);
            root.y=sand(root.xz);
        }
        // Walk the path from this segment back to its root.
        float w=.21*pow(max(0.,sin(PI*u)),.32);
        vec3 p=vec3(w*ring.x,u*1.37-.16,w*ring.y);
        data=vec3(ring.x,-.33*cos(PI*u),ring.y);
        for(int j=0;j<4 && node>1;j++){
            int seed=node+43*tree;
            mat2 bend=rot((node%2==0?1.:-1.)*(.32+.6*rnd(seed)));
            mat2 twist=rot(1.55*(rnd(seed+33)-.5));
            p.xy=bend*p.xy; data.xy=bend*data.xy;
            p.xz=twist*p.xz; data.xz=twist*data.xz;
            p*=.68+.24*rnd(seed+74);
            p.y+=.68+.33*rnd(seed+5);
            node/=2;
        }
        return root+p*(tree>=72?.46:1.)*(.32+.65*rnd(tree+6))*uP[2];
    }
    if(g==5){
        vec3 root=bed(i/7+517);
        if(i>=860) root=border(i);
        root.xz+=3.6*(vec2(rnd(i),rnd(i+53))-.5);
        root.y=sand(root.xz);
        return root+data*(i>=860?.33:1.)*(.09+.76*pow(rnd(i+34),2.))*vec3(1.,.63,.85);
    }
    if(g==6){
        int school=i/26;
        float a=float(school)*2.37 + .53*rnd(i) + .093*uTime;
        float r=7.+2.*float(school%4)+2.5*rnd(i+80);
        vec3 root=vec3(r*cos(a),3.+float(school%5)+2.*rnd(i+1)+sin(a*3.),r*sin(a)+3.);
        if(school==8){
            a=-1.36+.67*rnd(i)+.124*uTime;
            r=5.+1.5*rnd(i+80);
            root=vec3(r*cos(a),3.1+1.7*rnd(i+1)+1.33*cos(a),r*sin(a)+4.);
        }
        // Pinched peduncle and forked caudal fin.
        float body=pow(max(.001,sin(PI*min(1.,u/.75))),.68);
        float fin=max(0.,u-.7)*2.9;
        vec3 p=vec3(.5-u-.14*fin*abs(ring.x),.17*(body+fin)*ring.x,.082*body*ring.y);
        p.z+=.09*u*u*sin(8.*u-7.*uTime+float(i));
        p.xz=rot(a+.5*PI)*p.xz;
        return root+p*(.27+.36*rnd(i+62))*uP[3];
    }
    if(g==7){
        vec3 root=bed(i/5+803);
        if(i>=320) root=border(i/5+20);
        root.xz+=vec2(rnd(i+91),rnd(i))-.5;
        root.y=sand(root.xz)-.07;
        float wave=sin(7.*TAU*u+float(i));
        vec2 lip=v*(1.+.08*wave)*vec2(cos(TAU*u),sin(TAU*u));
        return root+uP[2]*(i>=320?.53:1.)*(.24+.6*rnd(i+7))*vec3(lip.x,sqrt(v)+v*(.15*wave+.45*lip.x),lip.y);
    }
    vec3 root=vec3(40.*rnd(i)-20.,mod(15.*rnd(i+99)+.13*uTime,15.),40.*rnd(i+311)-20.);
    return root+.016*rnd(i+71)*data;
}
`,
 sky:`

vec3 waterColor(vec3 d) {
    float glow=pow(max(0.,dot(uSun,d)),4.);
    return mix(vec3(.014,.144,.246),vec3(.014,.49,.6),smoothstep(-.32,.5,d.y))
         + glow*vec3(.14,.4,.36);
}
float ripples(vec2 p) {
    float t=.17*uTime;
    float a=grain3(vec3(p,t));
    float b=grain3(vec3(p*1.91+a,t+9.));
    float focus=abs(a+.54*b-.76);
    return .77*exp2(-730.*focus*focus)+.23*exp2(-83.*focus*focus);
}
// Integrate thin layers of scattering parallel to the sun vector.
// Intersection in world space makes the shafts converge in perspective.
vec3 shafts(vec3 d,float dist) {
    vec2 slope=uSun.xz/uSun.y;
    vec2 origin=uEye.xz-uEye.y*slope;
    vec2 ray=d.xz-d.y*slope;
    float beam=0.;
    for(int j=0;j<4;j++){
        vec2 axis=j%2==0?vec2(.24,1.):vec2(1.,-.21);
        float plane=j<2?-4.:6.;
        float speed=dot(ray,axis);
        if(abs(speed)<.025) continue;
        float t=(plane-dot(origin,axis))/speed;
        float y=uEye.y+t*d.y;
        if(t<0. || t>dist || y>20.) continue;
        float x=dot(origin+t*ray,vec2(-axis.y,axis.x));
        float broad=noise(vec2(.48*x,float(j)+.07*uTime));
        float streak=noise(vec2(2.7*x,.11*uTime));
        float weight=smoothstep(0.,3.,min(t,dist-t))*smoothstep(.03,.31,abs(speed));
        weight*=smoothstep(-3.,12.,y)*(1.-smoothstep(14.,20.,y))*exp(-t*.037);
        beam+=weight*broad*broad*(.36+.64*streak);
    }
    return vec3(.46,.74,.71)*beam*(.56+.77*max(0.,dot(d,uSun)))*uFog;
}
vec3 sky(vec3 d) {
    vec2 p=uEye.xz+d.xz*max(2.,19.-uEye.y)/max(.11,d.y);
    vec3 q=vec3(.36*p,.105*uTime);
    float swell=grain3(q)+.39*grain3(q*2.26)+.18*grain3(q*5.1)-.785;
    float window=smoothstep(.61,.73,d.y+.39*swell);
    float facing=max(0.,dot(d,uSun));
    vec3 ceiling=waterColor(d)*(.94+swell*.84);
    ceiling+=window*vec3(.37,.52,.49)+ripples(p*.82)*.12;
    ceiling+=vec3(1.2,1.,.77)*pow(facing,11.)*(.69+window*1.3);
    return mix(waterColor(d),ceiling,smoothstep(.22,.62,d.y))+shafts(d,60.);
}
`,
 fragment:`
const vec3 milk=vec3(.92,.975,.95), ink=vec3(.014,.145,.405), gold=vec3(1.08,.65,.14);
float inside(float d) {
    float w=max(.001,.62*fwidth(d));
    return smoothstep(-w,w,-d);
}
// Eight-petal chrysanthemum medallions and linked quatrefoils.
vec3 glaze(vec2 tile) {
    vec2 q=abs(fract(tile)-.5);
    float r=length(q), a=atan(q.y,q.x+.0001);
    float petal=.27+.083*cos(8.*a);
    float blue=inside(r-petal)-inside(abs(r-.77*petal)-.012);
    blue+=inside(abs(r-.43)-.02);
    float corner=length(q-.5);
    blue+=inside(corner-.24)-inside(abs(corner-.16)-.014);
    blue+=inside(length((q-vec2(.49,.12))*vec2(1.,.43))-.038);
    blue+=inside(length((q.yx-vec2(.49,.12))*vec2(1.,.43))-.038);
    vec3 pigment=mix(ink,vec3(.04,.42,.73),.45+.36*cos(44.*r+4.*a));
    vec3 china=mix(milk,pigment,clamp(blue,0.,1.));
    return mix(china,gold,inside(min(r,corner)-.056));
}
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float shadow) {
    float u=uv.x, t=uv.y, ao=1.;
    vec3 base=milk;
    if(g>=1 && g<=5) {
        vec3 norm=normalize(data);
        n=dot(norm,v)<0.?-norm:norm;
    }
    if(g==0) {
        float furrow=sin(23.*p.z+6.*sin(p.x)+5.*noise(p.xz));
        base=vec3(.94,.84,.67)*(.78+.2*grain3(p*93.)+.07*grain3(p*2.1));
        n=normalize(n+vec3(.03,0.,.17)*furrow);
    } else if(g<=2) {
        float phase=u*116.+.16*sin(u*132.)+.75*cos(TAU*t);
        float groove=abs(fract(phase)-.5);
        float fade=1.-smoothstep(.19,.55,fwidth(phase));
        base=mix(milk,ink,fade*inside(groove-.12));
        base=mix(base,gold,fade*inside(groove-.048));
        // Emboss radial flutes with an analytic tangent.
        vec3 axis=dFdx(p)*dFdy(t)-dFdy(p)*dFdx(t);
        axis*=sign(dFdx(u)*dFdy(t)-dFdy(u)*dFdx(t));
        n=normalize(n+.47*fade*sin(TAU*phase)*axis/max(1.e-12,length(axis)));
        float band=abs(t-.5);
        vec3 filigree=glaze(uv*vec2(85.,10.)*uP[4]);
        base=mix(base,filigree,inside(.385-band));
        base=mix(base,gold,inside(abs(band-.385)-.005));
        ao=.47+.53*smoothstep(-1.,-.1,cos(TAU*t));
    } else if(g==3) {
        base=glaze(uv*vec2(39.,7.)*uP[4]);
        float rim=abs(fract(9.*u)-.5);
        base=mix(base,ink,inside(rim-.052));
        base=mix(base,gold,inside(abs(rim-.029)-.009));
    } else if(g==4) {
        int tree=i/31;
        base=tree%3==0?mix(ink,milk,u):mix(vec3(.84,.24,.21),vec3(1.,.68,.53),u);
        if(tree%4==2)base=mix(ink,vec3(.13,.74,.72),u);
        base*=.84+.27*noise(uv*25.);
        base=mix(base,gold,smoothstep(.86,.98,u));
    } else if(g==5) {
        base=i%4==0?glaze(uv*vec2(5.,9.)):mix(milk,ink,rnd(i));
    } else if(g==6) {
        base=i%4==0?milk:gold;
        float eye=length(vec2(u-.14,abs(t-.5)-.296));
        base=mix(base,ink,inside(eye-.026)+.65*inside(abs(u-.62)-.026));
    } else if(g==7) {
        base=mix(ink,i%4==0?milk:vec3(.09,.78,.78),t)*(.8+.19*cos(48.*TAU*u));
        base=mix(base,gold,inside(.956-t));
    }
    float dist=length(uEye-p);

    float fleck=grain3(25.*p)-.5;
    n=normalize(n+vec3(.052,-.027,.043)*fleck);
    base*=.95+.11*grain3(p*4.)+.095*fleck;
    vec2 column=p.xz-uSun.xz*p.y/uSun.y;
    float pool=grain3(vec3(column*.23,.051*uTime));
    float lace=ripples(column*1.33)*uP[5];
    float sunlit=shadow*(.35+.57*pool+.48*lace)*(.79+.24*smoothstep(0.,8.,p.y));
    if(g!=0) ao*=mix(.39,1.,smoothstep(-.2,1.2,p.y));
    float lambert=max(0.,dot(n,uSun));
    // Broad underwater skylight and warm bounce from the sand.
    vec3 light=mix(vec3(.26,.29,.33),vec3(.39,.63,.75),.5+.5*n.y);
    light+=sunlit*(.09+lambert)*vec3(1.,.99,.83);
    // A pool of refracted light enters through the channel between vaults.
    vec3 key=normalize(vec3(-.68,.5,-.43));
    float channel=.19+.44*exp(-.11*pow(abs(p.x+.77*p.y-1.),2.));
    light+=channel*(.55+.48*lace)*max(0.,dot(n,key))*vec3(.95,.97,.93);
    vec3 color=base*light*ao;
    if(g!=0){
        vec3 ray=reflect(-v,n);
        float rim=pow(1.-abs(dot(n,v)),3.);
        float sun=max(0.,dot(ray,uSun));
        vec3 spec=vec3(1.,.96,.85)*shadow*(.26*pow(sun,9.)+1.6*pow(sun,111.));
        spec+=vec3(.45,.85,.94)*smoothstep(.23,.91,ray.y)*(.12+.46*rim);
        // Glazed enamel reflects the bright ceiling. Thin edges transmit light.
        float glint=max(dot(ray,key),0.);
        spec+=channel*(.39*pow(glint,10.)+.91*pow(glint,77.))*vec3(.79,.98,1.);
        color+=spec*ao+base*rim*(.14+.54*sunlit);
    }
    if(g==6) color+=base*.43;
    if(g==8) color=vec3(.68,1.24,1.27);
    float mist=1.-exp(-uFog*(.014*dist+.00086*dist*dist));
    return mix(color,waterColor(-v),mist)+shafts(-v,dist);
}
`
}

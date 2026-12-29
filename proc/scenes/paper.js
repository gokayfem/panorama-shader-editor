// An engraved folio. Each raised shape shears toward the top of the chart
// as its hinge closes. A shallow stack of pages remains at zero degrees.
export default {
  id:'paper', name:'Folded Sea',
  camera:[-1,5.2,-22,3,-2,48],
  views:[[0,69,-1,0,-89,54],[-37,3.85,-28,8,-2,46]],
  sun:[-.8,.78,-.46], shadow:43, water:false,
  params:[
    ['Fold angle',0,90,90,.5],['Wave curl',0,2,1,.01],
    ['Paper thickness',.4,2,1,.01],['Ink coverage',0,1,1,.01],
    ['Wind',0,2,1,.01],['Ridge height',.25,1.5,1,.01],
    ['Cliff height',.5,1.6,1,.01],['Kraken reach',.6,1.32,1,.01]
  ],
  groups:[
    // Chart, swells, mountain ridges and their rear stays
    [0,1,1,1,1], [1,76,4,120], [2,32,4,18], [3,3,1,54],
    // Sea arch, cottages and trees
    [4,80,4,7],[5,4,4,25],[6,4,6,66],
    // Breakers, spindrift, basalt
    [7,64,4,40],[8,9,4,220],[9,6,3,216],
    // Gulls, clouds, kraken and arms
    [13,8,1,44],[14,72,4,8],[15,52,4,1],[16,72,4,8]
  ],
  staticGroups:[0,2,3,4,5,6,9,14,15],
  labels:['Breaker','Rocks','Headland','Mountain','Wave','Flock','Cloud','Kraken'],
  parts:`
int part(int g,int i){
    if(g==0)return 0;
    if(g==1)return 5000+i;
    if(g==2||g==3){
        int k=g==2?i:i/3;
        return 4000+k;
    }
    if(g<=6)return 3000;
    if(g==9)return i<72?3000:2000+(i-72)/36;
    if(g<9)return 1000+(g==7?i/4:i/22);
    if(g>=15)return 8000;
    return g==13?6000+i/11:7000+i;
}`,
  common:`
float rnd(int i){return hash(float(i)+uSeed*7.37);}
vec2 unit(float angle){return vec2(cos(angle),sin(angle));}
float sq(float x){return x*x;}
float opened(){return sin(radians(uP[0]));}
vec3 ivory=vec3(1.09,1.,.81), gild=vec3(1.,.69,.27);
vec3 ink=vec3(.081,.18,.24), dusk=vec3(.143,.37,.44);
vec3 jade=vec3(.15,.56,.55), cherry=vec3(.86,.204,.126);
vec3 air=vec3(1.,.87,.69);
`,
  vertex:`
// An extruded slice of card. The four facets follow its two faces and rims.
vec2 slice(float v){
    return vec2(v==.25||v==.5?1.:0.,(v>=.5&&v<1.?.5:-.5)*.107*uP[2]);
}
vec4 ridge(int i){
    // x, z, span, altitude
    if(i<7)return vec4(float(2*i-7)*8.,19.+rnd(i),17.+5.*rnd(i+33),7.+4.3*rnd(i+2));
    if(i==15)return vec4(-46.,-12.,10.,7.45);
    if(i==12)return vec4(-26.,-6.,13.,7.45);
    if(i==14)return vec4(-17.,-19.,10.,7.45);
    if(i<15)return vec4((i%2==0?-1.:1.)*(21.+17.*rnd(i)),14.-float((i-7)/2)*10.,12.+6.*rnd(i+55),5.+5.*rnd(i+31));
    return vec4(float(2*i-33)*11.,-26.+rnd(i)*1.6,16.+7.*rnd(i*4),6.+6.*rnd(i));
}
vec2 crag(int i,float x){
    int k=int(round(x*32.));
    float corrugation=(k%2==0?.9:0.)+.45*rnd(i*80+k);
    float h=(1.-abs(2.*x-1.))*(.69+.19*rnd(i*87+k)+.2*sin(x*23.+float(i)));
    return vec2(h,corrugation);
}
// Seven parallel cuts expose the layered lip of a sea arch. Cottages
// and wind-bent trees use this same profile to sit on each terrace.
vec2 cliffs(float x,float layer){
    float dx=x-8.55-.35*layer;
    float r=4.-.33*layer;
    float opening=sqrt(max(0.,1.-sq(dx/r)))*(5.51-.19*layer);
    float coast=.52*sin(1.18*x)+.18*cos(3.62*x)+.34*noise(vec2(x*1.84,layer));
    float top=8.+.31*layer+.62*sin(.86*layer)-.048*sq(x-10.)+coast;
    float edge=min(x-1.,17.5-x)+.37*sin(layer);
    float extent=smoothstep(.55,2.84,edge);
    return vec2(opening*(.97+.07*sin(1.82*x)+.025*sin(5.3*x)),top*extent)*uP[6];
}
vec3 coast(int g,int i,vec2 uv,out vec3 data){
    float u=uv.x,t=uv.y;
    vec2 card=slice(t);
    data=vec3(0.);
    if(g==2||g==3){
        int k=1+(g==2?i:i/3);
        vec4 r=ridge(k);
        float x=g==2?u:.3125+.1875*float(i%3);
        vec2 m=crag(k,x);
        float floorZ=r.y+m.y;
        float h=r.w*m.x*uP[5];
        if(g==2){
            data=vec3(m.x*card.x,m.x,m.y);
            return vec3(r.x+(x-.5)*r.z,h*card.x,floorZ+card.y);
        }
        // Scored triangular stays on the backs of the paper mountains.
        int j=int(round(u*3.));
        float d=j==3?2.4:j==2?1.85:0.;
        float y=j==0?h*.73:j==1?h*.57:.03;
        return vec3(r.x+(x-.5)*r.z+.47*(t-.5),y,floorZ+d);
    }
    if(g==4){
        float layer=float(i);
        float x=mix(1.,17.5,u);
        vec2 ends=cliffs(x,layer);
        float y=mix(ends.x,ends.y,card.x);
        float score=.8*noise(vec2(x,0.))+.27*noise(vec2(x*2.43,0.));
        float z=7.4+.722*layer+sign(card.y)*.362+score;
        data=vec3(y,ends)/uP[6];
        return vec3(x,y,z);
    }
    if(g==5){
        // Staggered gables follow the slope. Foundations disappear into the cut.
        vec2 row=vec2(float(i%9),float(i/9));
        float x=4.44+1.08*row.x+.52*row.y;
        float layer=1.+2.*row.y;
        vec3 site=vec3(x,cliffs(x,layer).y,7.92+.722*layer);
        int j=int(round(4.*t));
        vec2 q=.68*unit(TAU*u+PI*.25);
        float h=.9+.73*rnd(i);
        if(j==2||j==3)q*=1.09;
        if(j==4)q.x=0.;
        float y=j==0?-1.2:j<=2?h:j==3?h+.073:h+.52;
        data.y=y/h;
        return site+vec3(q,y).xzy;
    }
    int j=int(round(t*6.));
    float layer=float(i%4)*2.;
    float x=3.36+11.66*rnd(i+13);
    vec3 site=vec3(x,cliffs(x,layer).y,7.97+.722*layer);
    float y=float(j)*.21, scale=.29+1.38*rnd(i+188);
    float width=j==6?0.:(1.53-y)*(j%2==0?.14:.09);
    vec2 branch=width*unit(TAU*u)-vec2(.18*sq(y),0.);
    return site+scale*vec3(branch,j==0?-.8:y).xzy;
}
// Each copper arm follows a logarithmic spiral ending in a rolled tip.
vec3 kraken(int g,int i,vec2 uv,out vec3 data){
    vec2 card=slice(uv.y);
    float u=uv.x,z=card.y;
    vec2 p;
    if(g==15){
        float r=sqrt(max(u*(1.-u),0.))*2.;
        p=vec2((card.x-.5)*3.51*r*(.73+.35*u),1.+4.6*u);
    }else{
        float layer=float(i/2);
        float s=i%2==0?-1.:1.;
        float theta=-.98+3.1*u+.14*sin(2.7*layer+s)*sin(PI*u);
        float sz=uP[7]*(1.65+.54*(3.-layer))*(1.+.26*sin(float(i*7)));
        float a=PI+theta*PI;
        float reach=2.14*sz;
        float r=sz*exp(-1.93*u);
        vec2 point=reach*vec2(.72,.38)-r*unit(a);
        vec2 neck=mix(vec2(.49,2.13),point,smoothstep(0.,.18,u));
        vec2 normal=unit(a+.2);
        float width=pow(max(0.,1.-u),.91)*1.07;
        p=neck+normal*width*(card.x-.5);
        float tilt=.43-.15*layer+.035*sin(.9*uTime+s*layer)*uP[4]*opened();
        p=rot(tilt)*p;
        p.x*=s;
        z+=.88-.35*layer;
    }
    data=vec3(p,card.x);
    return vec3(-35.+p.x,p.y,-15.+z);
}
// Curl several nested pieces of card toward one another.
vec3 breaker(int g,int i,vec2 uv,out vec3 data,out float origin){
    float u=uv.x;
    vec2 q=slice(uv.y);
    vec2 p;
    float z=q.y;
    if(g==9){
        // Fractured basalt clustered around the arch and outer shoals.
        int k=i/36;
        vec2 site=k<2?vec2(k==0?3.03:15.3,7.3):
                  k==2?vec2(-16.,3.):k==3?vec2(-32.,13.):
                  k==4?vec2(29.,-19.):vec2(-28.,-11.);
        vec2 off=unit(TAU*rnd(i+948))*sqrt(rnd(i+82))*vec2(3.1,1.63);
        int j=int(round(uv.y*3.));
        float r=.23+.64*rnd(i+83);
        float h=(.71+2.94*rnd(i+301))*(1.-.25*length(off));
        float y=j==0?0.:j==1?.66:1.;
        vec2 rock=r*unit(TAU*(u+rnd(i+94)));
        rock*=j==3?0.:1.-.3*y;
        data=vec3(rock,y);
        origin=site.y;
        return vec3(site+off+rock,y*(h+.17*rock.x)).xzy;
    }
    int k=g==7?i/4:i/22;
    vec2 site=k==0?vec2(-11.,-3.):k==1?vec2(11.,-2.):
              k==2?vec2(-5.8,-4.6):k==3?vec2(-27.,-16.):
              k==4?vec2(-43.,-15.):k==5?vec2(23.,1.):
              k==6?vec2(-22.,13.):k==7?vec2(18.,-15.):
              k==8?vec2(-13.,1.):vec2(34.,-19.);
    float size=k==0?2.:k==1?1.7:k==2?1.:.92+rnd(k*77);
    float wind=.094*uP[4]*sin(1.31*uTime+float(k))*opened();
    if(g==7){
        float layer=float(i%4);
        float scale=1.-.165*layer;
        float t=PI*(1.21-(1.19+wind)*u);
        vec2 d=unit(t);
        float r=1.-.57*u+.11*sin(u*4.);
        r+=(q.x-.5)*max(1.7-1.72*u,0.);
        p=(vec2(0.,.66)+d*r)*scale;
        p.y-=1.-smoothstep(0.,.12,u);
        p.x+=layer*.34-.19;
        z-=layer*.35;
        data=vec3(q.x,layer,t);
    }else{
        float r=rnd(i+84);
        p=vec2(2.24*r-.87,1.91-r*r+.64*wind+.66*rnd(i+5));
        p+=q.x*unit(TAU*u)*(.02+.05*rnd(i+62));
        data=vec3(r);
    }
    size*=sqrt(uP[1]);
    p*=size;
    origin=site.y;
    return vec3(site.x+p.x*(k%2==0?1.:-1.),p.y,origin+z);
}
vec3 model(int g,int i,vec2 uv,out vec3 data){
    data=vec3(0.);
    if(g==0)return vec3(800.*(uv-.5),0.).xzy;
    float u=uv.x,t=uv.y;
    vec2 q=slice(t);
    vec3 p;
    float origin=0.;
    if(g==1){
        int pile=i/3;
        float seed=rnd(pile),layer=float(i%3);
        vec2 home=vec2(82.*(seed-.5),46.*(rnd(pile+17)-.55));
        if(pile<3)home=pile==0?vec2(-6,-4.):pile==1?vec2(6.2,-2.91):vec2(9.,5.8);
        if(pile==3)home=vec2(-35,-15.8);
        // Keep the bearings legible and leave the western bay clear.
        if(pile>3){
            if((abs(home.x+1.)<10.&&abs(home.y+10.)<4.)||
               (abs(home.x+25.)<11.&&abs(home.y-3.)<4.5))home.y+=8.;
        }
        origin=home.y;
        float span=pile<4?14.:4.+10.*rnd(pile+93);
        float envelope=clamp(4.*sin(PI*u),0.,1.);
        float a=u*span*2.55+seed*24.+layer*1.22+1.2*sin(uTime*.89+seed*4.)*uP[4]*opened();
        float swell=(.55+.29*sin(a)+.1*sin(a*1.54))*(1.-.19*layer);
        float h=envelope*swell*uP[1];
        p=vec3(home.x+(u-.5)*span+q.x*.51*h,q.x*h,home.y+q.y-.37*layer);
        data=vec3(h,q.x,q.x*h);
    }else if(g<=6){
        p=coast(g,i,uv,data);
        origin=(g==2||g==3)?ridge(1+(g==2?i:i/3)).y+1.:10.;
    }else if(g<10){
        p=breaker(g,i,uv,data,origin);
    }else if(g==13){
        int k=i/11;
        vec3 home=k==0?vec3(8,7,1):k==1?vec3(-17,7,6):k==2?vec3(22,10,9):vec3(-27,7,-14);
        float arm=abs(2.*u-1.);
        p=home+vec3(6.*rnd(i+3)-3.,2.5*rnd(i),3.*rnd(i+87));
        p+=vec3(u-.5,.11*sin(PI*arm)+arm*.15*sin(.8*uTime+float(i))*opened()+.067*t*(1.-arm),.13*t*(1.-arm));
        origin=p.z;
    }else if(g>=15){
        p=kraken(g,i,uv,data);
        origin=-15.;
    }else{
        float x=(float(i%4)-1.5)*22.,z=(i<4?13.:-23.);
        float h=10.+6.*rnd(i+42);
        if(i==4)z=-7.;
        float crest=.34*sin(PI*u);
        for(int j=0;j<7;j++){
            float r=(.75+.41*rnd(j+i*13))*(j==3?1.39:1.);
            float dx=12.*(u-.5)-float(j-3)*1.05;
            crest=max(crest,sqrt(max(0.,r*r-dx*dx)));
        }
        origin=z;
        p=vec3(x+14.*(u-.5),h+q.x*crest,z+q.y);
    }
    float a=radians(uP[0]);
    float pile=(g>=2&&g<=6)?6.:3.;
    float dz=p.z-origin;
    float y=sin(a)*p.y+cos(a)*.049*(pile-dz);
    return vec3(p.x,y,origin+mix(.2,1.,sin(a))*dz+cos(a)*p.y*.89);
}`,
  sky:`
float stripe(float d,float w,float px){
    px=max(.00001,px);
    return clamp((w-abs(d))/px+.5,0.,1.)*min(1.,2.*w/px);
}
float stroke(float d,float w){return stripe(d,w,fwidth(d));}
vec3 sky(vec3 d){
    vec3 sun=normalize(vec3(.11,.27,1.));
    float r=length(sun-d);
    vec3 c=mix(air,vec3(.21,.47,.54),smoothstep(-.09,.64,d.y));
    c=mix(c,vec3(1.,.55,.27),.64*exp(-2.2*r));
    c+=.23*vec3(1.,.78,.49)*exp(-6.*r);
    c=mix(c,vec3(1.41,1.07,.61),1.-smoothstep(.087,.0885,r));
    c+=.35*ivory*(stroke(r-.094,.001)+stroke(r-.12,.00064));
    return c+.062*(grain3(d*270.)-.5)+.12*(grain3(d*4.)-.5);
}`,
  fragment:`
float line(float x,float w){return stroke(fract(x+.5)-.5,w);}
float disk(float d,float size){
    return clamp(.5+(size-d)/max(.00001,fwidth(d)),0.,1.);
}
float star(vec2 p){
    p=abs(p);
    return disk(max(p.x,p.y)+min(p.x,p.y)*4.,1.);
}
float fillMark(float x,float threshold,float footprint){
    return clamp(.5+(threshold-x)/footprint,0.,1.);
}
vec3 rose(vec3 c,vec2 p,float px){
    float d=length(p);
    float angle=atan(p.y,p.x+.00001)/TAU;
    float edge=stripe(d-.66,.012,px)+stripe(d-.74,.01,px)+stripe(d-.79,.011,px);
    edge+=stripe(d-.71,.033,px)*stripe(fract(48.*angle+.5)-.5,.088,11.*px);
    c=mix(c,gild,min(1.,edge));
    for(int i=0;i<3;i++){
        float scale=i==0?.44:i==1?.6:1.;
        float count=i==0?8.:4.;
        vec2 q=d*unit(TAU*(fract(angle*count+(i==2?.5:0.))-.5)/count)/scale;
        float win=fillMark(q.x+abs(q.y)*7.,1.,7.*px/scale);
        c=mix(c,mix(ink,i==2?gild:ivory,step(q.y,0.)),win);
    }
    c=mix(c,ink,fillMark(d,.116,px));
    return mix(c,gild,fillMark(d,.08,px));
}
// Engraved survey soundings. One sloping, variable stroke per mark.
float digit(vec2 p,int i,float px){
    p.x-=p.y*.14;
    float d=10.;
    if(i==1)d=min(length(vec2(p.x,max(abs(p.y)-.45,0.))),
                   length(vec2(p.y+.45,max(abs(p.x)-.16,0.))));
    if(i==8)d=abs(length(vec2(p.x,abs(p.y)-.224))-.215);
    if(i==6||i==9){
        if(i==9)p=-p;
        d=abs(length(p+vec2(0,.236))-.208);
        if(p.x<0.||p.y>.39)d=min(d,abs(length(p*vec2(1.97,1))-.45)*.66);
    }
    if(i==7){
        d=length(vec2(p.y-.4,max(0.,abs(p.x)-.2)));
        if(abs(p.y)<.45)d=min(d,abs(p.x-.46*p.y));
    }
    return stripe(d,.047,px);
}
vec3 chart(vec2 p){
    // Sample the footprint before diverging into individual path shapes.
    float px=.5*max(.00001,length(dFdx(p))+length(dFdy(p)));
    vec2 d=vec2(52,32)-abs(p);
    float rim=min(d.x,d.y);
    if(rim<0.)return ink*.71;
    if(length(d-1.1)<.88)return rose(ink,(d-1.1)/.87,px/.87);
    if(rim<1.62){
        vec3 c=ivory*.83;
        float a=d.x<d.y?p.y:p.x;
        float w=stroke(rim-1.,.046)+stroke(rim-.57,.035);
        w+=disk(abs(rim-.79),.2)*step(.5,fract(a/4.));
        return mix(c,ink,min(w,1.));
    }
    if(rim<1.98)return mix(ink,gild,stroke(rim-1.79,.03));
    float fade=smoothstep(1.5,18.,rim);
    vec3 c=mix(dusk,jade,.7-.63*fade);
    c+=vec3(.07,.19,.14)*(grain3(vec3(p*.11,.4))-.5);
    vec2 a0=p-vec2(9.4,10.3);
    float sh=length(vec2(abs(a0.x)-5.55,a0.y*.87))-3.33;
    float coast=min(sh,length(vec2(p.x*.25,2.*(p.y-22.)))-10.);
    coast+=2.*noise(p*.63)+2.*noise(p*.16)-2.;
    c=mix(c,vec3(.4,.73,.67),1.-smoothstep(-1.5,3.6,coast));
    c=mix(c,ivory*.87,disk(coast,0.));
    c=mix(c,ink,line(coast*1.51,.037)*exp(-abs(coast)*.3));
    // Two wind roses carry interlocking rhumb lines across the entire sea.
    vec2 a=p+vec2(1.,10.), b=p-vec2(-25.,3.);
    float grid=max(line(p.x*.14,.0024),line(p.y*.14,.0024));
    float rhumb=stroke(length(a)*sin(16.*atan(a.y,a.x+.0001))*.0625,.015);
    rhumb=max(rhumb,stroke(length(b)*sin(16.*atan(b.y,b.x+.0001))*.0625,.015));
    c=mix(c,gild,.42*max(grid,rhumb));
    float track=p.y+5.9-2.2*sin(.29*p.x);
    c=mix(c,ivory,stroke(track,.033)*line(p.x*2.,.26));
    float b0=min(1.,.51*stroke(rim-2.23,.034)+.68*stroke(rim-2.085,.032));
    c=mix(c,ivory,b0);
    if(length(a)<4.)return rose(c,a/3.85,px/3.85);
    if(length(b)<5.)return rose(c,b/4.84,px/4.84);
    vec2 cell=p/3.6;
    float s=engHash(floor(cell));
    vec2 stamp=(fract(cell)-.25-.5*vec2(s,fract(37.*s)))*11.;
    if(abs(stamp.y)<.6&&abs(stamp.x)<1.){
        float v=digit(stamp-vec2(.3,0),6+int(4.*s),px*3.05);
        v+=digit(stamp+vec2(.32,0),s>.26?1:6,px*3.05);
        c=mix(c,ivory,.68*min(1.,v));
    }
    return c;
}
vec3 coastInk(int g,int i,vec2 uv,vec3 data){
    float u=uv.x,t=uv.y;
    if(g==2){
        vec3 c=mix(vec3(.185,.38,.47),jade,.29+.6*rnd(i));
        float e=data.x;
        float snow=e-.18*data.z+.07*noise(uv*26.);
        c=mix(c,ivory,step(.51,snow));
        c=mix(c,gild,.62*stroke(snow-.42,.008));
        c*=.86+.34*e+.18*data.z;
        c=mix(c,ink,.34*line(32.*u,.021));
        if(t>.25&&t<.5)c=ivory;
        return c;
    }
    if(g==3)return ivory*(1.-.45*line(3.*u,.01));
    if(g==4){
        float base=data.x-data.y;
        float fold=.35*sin(13.*u)+.68*sin(5.*u)+.13*cos(27.*u);
        float veins=data.x-.38*data.y+fold;
        vec3 cliff=mix(dusk,vec3(.74,.88,.79),.28+.72*smoothstep(0.,4.2,veins));
        cliff=mix(cliff,ivory,smoothstep(1.1,2.42,veins));
        cliff=mix(cliff,dusk,.14*line(1.6*veins,.045));
        cliff=mix(cliff,ink,.24*line(veins*.33,.058));
        if(i%2==1)cliff=mix(cliff,gild,.25);
        float lip=stroke(base-.091,.043)+.52*stroke(data.z-data.x-.28,.036);
        cliff=mix(cliff,gild,min(1.,lip));
        if(t>.25&&t<.5)cliff=mix(jade,gild,.27);
        if(t>.75)cliff=mix(ink,ivory,.27+.28*float(i%2));
        return cliff;
    }
    if(g==5){
        if(t>.25){
            vec3 roof=mix(cherry,dusk,step(.78,rnd(i)));
            return mix(roof,gild,.32*line(t*18.,.067));
        }
        vec2 win=abs(fract(vec2(8.*u,2.*data.y))-.5);
        vec3 wall=mix(ivory,gild,.24*rnd(i+56));
        if(data.y<0.)return wall*.75;
        return mix(wall,ink,disk(max(win.x,win.y*.67),.17));
    }
    return mix(ink,jade,.23+.64*rnd(i));
}
vec3 paint(int g,int i,vec2 uv,vec3 data,vec3 p){
    float u=uv.x,t=uv.y;
    if(g==0)return chart(p.xz);
    if(g==1){
        float below=data.x-data.z;
        vec3 c=mix(ink,jade,.83-.24*float(i%3)+.19*data.y);
        float edge=stroke(below,.052)+.62*stroke(below-.12,.016);
        return mix(c,i%4==2?gild:ivory,min(1.,edge));
    }
    if(g<=6)return coastInk(g,i,uv,data);
    if(g==7){
        float x=data.x;
        vec3 c=mix(jade,ink,.18+.17*data.y);
        float foam=.82+.07*sin(u*21.)-.1*pow(.5+.5*cos(u*65.),.55);
        c=mix(c,ivory,disk(foam,x));
        float band=stroke(x-.45,.009)+stroke(x-.09,.019)+stroke(x-.962,.02);
        return mix(c,gild,min(1.,band));
    }
    if(g==8)return mix(ivory,gild,.92*step(.64,data.x));
    if(g==9){
        vec3 c=mix(ink,dusk,rnd(i));
        if(t>=.667)return mix(ivory,jade,rnd(i+15));
        return mix(c,gild,.19*stroke(data.z-.82+.06*data.x,.025));
    }
    if(g==15||g==16){
        vec2 q=data.xy;
        vec3 c=mix(vec3(.39,.075,.148),cherry,clamp(.34+.18*q.y,0.,1.));
        float edge=stroke(data.z-.034,.018)+stroke(data.z-.968,.018);
        if(g==15){
            q.x=abs(q.x);
            float eye=length(q-vec2(.63,3.13));
            c=mix(c,gild,disk(eye,.36));
            c=mix(c,ink,disk(eye,.279));
            c=mix(c,ivory,disk(length(q-vec2(.53,3.22)),.07));
            edge+=star((q-vec2(0.,4.26))*2.)+star((q-vec2(.51,4.62))*4.6);
        }else{
            c*=1.-.10*float(3-i/2);
            c=mix(c,ink,disk(data.z,.29)*.58);
            float cup=length(vec2((fract(u*44.)-.5)*.55,data.z-.156));
            edge+=stroke(cup-.089,.028);
        }
        return mix(c,gild,min(1.,edge));
    }
    if(g==13)return mix(dusk,ink,.9*smoothstep(.23,.46,abs(u-.5)));
    return ivory;
}
vec3 shade(int g,int i,vec2 uv,vec3 data,vec3 p,vec3 n,vec3 v,float shadow){
    vec3 c=mix(ivory,paint(g,i,uv,data,p),uP[3]);
    // Pulp flecks, tooth and the long grain of laid cotton paper.
    float grain=.26*(grain3(p*49.)-.5)+.085*(grain3(p*vec3(8.,69.,42.))-.5)
               +.082*(grain3(p*3.8)-.5);
    float rise=opened();
    vec3 bounce=mix(vec3(.59,.56,.55),vec3(.54,.66,.75),n.y*.5+.5);
    vec3 light=bounce+vec3(.66,.53,.42)*max(dot(n,uSun),0.)*shadow;
    float joint=g==0?1.:.77+.23*smoothstep(0.,.54,p.y);
    float foil=clamp(min(c.r-c.b,c.g-c.b)*3.,0.,1.);
    float burnish=max(0.,dot(n,normalize(v+uSun)));
    c+=gild*.33*foil*pow(burnish,12.)*rise;
    c*=mix(vec3(.967),light*joint,rise)*(1.+grain);
    float dist=length(p-uEye);
    float fog=1.-exp(-max(0.,dist-14.-max(0.,uEye.y-8.))*.013*uFog);
    return mix(c,air,fog);
}`
}

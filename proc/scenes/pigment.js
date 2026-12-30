import {finish} from '../finish.js'

// Display-referred inks. Keep the native look's dry edge on the darker side.
export const ink=finish.replace('float y=',`
    if(engStyle==0){
        float lum=dot(c,vec3(.26,.61,.13));
        float edge=smoothstep(.071,.54,e);
        vec3 pigment=c+.065*(c-lum);
        // Colored contour in shadow, small broken highlights on lit edges.
        pigment=mix(pigment,vec3(.039,.024,.115),edge*.47*(1.-smoothstep(.33,.78,lum)));
        pigment+=.065*edge*smoothstep(.57,.94,lum);
        return pigment+.018*(engHash(gl_FragCoord.xy)-.5);
    }
    float y=`)
export const pigment=`
float brush(vec3 q){
  return grain3(q)*.51+grain3(q*2.13)*.25+grain3(q*4.77)*.14+grain3(q*10.3)*.07+grain3(q*24.)*.03;
}
vec2 circle(float u){return vec2(cos(TAU*u),sin(TAU*u));}
vec3 air(vec3 c,vec3 p,vec3 tint,float density){
  return mix(tint,c,exp(-density*uFog*length(p-uEye)));
}
`
export const clouds=(sunset=false)=>`
vec3 sky(vec3 d){
  bool dusk=${sunset};
  float h=abs(d.y);
  float r=length(d-uSun);
  vec3 rim=dusk?vec3(1.34,.79,.57):vec3(.61,.94,1.24);
  vec3 deep=dusk?vec3(.092,.59,.86):vec3(.077,.35,.9);
  vec3 bg=mix(deep,vec3(.25,.88,1.12),exp(-2.7*h));
  bg=mix(bg,rim,exp(-7.*h));
  // Perspective strokes at high altitude. The domain is continuous at the poles.
  vec2 plane=d.xz/(.16+h);
  float sweep=plane.y+.42*sin(plane.x*1.63)+.19*plane.x;
  float feather=brush(vec3(plane.x*.96+.009*uTime,sweep*8.,11.));
  vec3 streamer=dusk?vec3(1.41,.73,.68):vec3(.95,1.14,1.19);
  bg=mix(bg,streamer,.66*smoothstep(.57,.74,feather)*smoothstep(.12,.41,h));
  // A slower bank of cumulus. Offset samples estimate which faces catch the light.
  vec3 q=d*vec3(5.,5.6,5.)+vec3(.007*uTime,8.,3.);
  q.y+=1.33*d.x*d.z;
  vec3 tangent=normalize(uSun-d*dot(uSun,d)+vec3(.0001));
  float mass=brush(q);
  float flank=brush(q+.18*tangent);
  float edge=mass-.357-.51*h;
  if(dusk && d.y<0.)edge+=.34+h*.5;
  float light=clamp(.58+(mass-flank)*3.25-.55*max(edge,0.),0.,1.);
  vec3 base=dusk?vec3(.58,.32,.61):vec3(.39,.56,.91);
  vec3 mid=dusk?vec3(1.31,.55,.42):vec3(.85,.97,1.27);
  vec3 high=dusk?vec3(1.62,1.04,.58):vec3(1.45,1.25,1.01);
  float tint=(floor(light*6.)+smoothstep(.36,.63,fract(light*6.)))/6.;
  vec3 paint=mix(base,mid,smoothstep(.0,.58,tint));
  paint=mix(paint,high,smoothstep(.56,.97,tint));
  paint+=vec3(.63,.5,.3)*exp(-53.*abs(edge))*(.48+light);
  bg=mix(bg,paint,smoothstep(0.,.006,edge));
  bg=mix(bg,rim,.68*exp(-17.*h));
  return bg+vec3(1.88,.86,.14)*exp(-6.*r)+2.*(1.-smoothstep(.046,.047,r));
}
`
export const size=name=>[name,.55,1.5,1,.01]

// The reflected scene is rendered from a mirrored camera by the engine.
export const lagoon=`
vec3 lagoon(vec3 p,vec3 v,float sh,float surf){
  vec3 q=vec3(p.x*.93,p.z*3.3,uTime*.65);
  float ripple=brush(q);
  vec2 bend=vec2(ripple-.5,grain3(q+17.)-.5);
  vec3 mirror=reflection(p,bend*vec2(.029,.067));
  vec3 aqua=mix(vec3(.008,.31,.57),vec3(.01,.91,.82),.74*sh+.26*ripple);
  vec3 c=mix(aqua,mirror*vec3(.76,1.,1.08),.08+.64*pow(1.-abs(v.y),3.));
  float lace=grain3(vec3(p.xz*.72+2.*bend*.31,uTime*.34));
  float foam=(1.-smoothstep(.012,.04,abs(lace-.5)))*surf;
  float spark=dot(reflect(-v,normalize(vec3(bend.x,1.,bend.y))),uSun);
  return c+vec3(.8,1.,.94)*(foam+smoothstep(.699,.74,ripple)*sh+.9*smoothstep(.98,.998,spark));
}
`

const rad=Math.PI/180
export function axes(camera){
    const a=camera[3]*rad,b=camera[4]*rad
    const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
    return [[ca,0,-sa],[-sa*sb,cb,-ca*sb],[sa*cb,sb,ca*cb]]
}
const scale=(v,s)=>v.map(x=>x*s)
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
function row(v,eye,s,add=0){return [...scale(v,s),add-dot(v,eye)*s]}
function matrix(...rows){
    return new Float32Array(rows[0].flatMap((_,i)=>rows.map(r=>r[i])))
}
export function projection(camera,aspect,reflect=false){
    const mirror=v=>reflect?[v[0],-v[1],v[2]]:v
    const [r,u,f]=axes(camera).map(mirror),eye=mirror(camera.slice(0,3))
    // Keep the field of view on the shorter screen axis, including portrait phones.
    const h=Math.tan(camera[5]*rad*.5)/Math.min(1,aspect),w=h*aspect,far=450,near=.055
    const vp=matrix(row(r,eye,1/w),row(u,eye,1/h),
        row(f,eye,(far+near)/(far-near),-2*near*far/(far-near)),row(f,eye,1))
    return {vp,eye,ray:[...scale(r,w),...scale(u,h),...f]}
}
export function lighting(sun,angle,size){
    const a=Math.atan2(sun[0],sun[2])/rad+angle
    const b=Math.atan2(sun[1],Math.hypot(sun[0],sun[2]))/rad
    const [r,u,f]=axes([0,0,0,a,b])
    const mid=[0,3,0]
    return {sun:f,vp:matrix(row(r,mid,1/size),row(u,mid,1/size),row(f,mid,-1/(size*2)),[0,0,0,1])}
}

// One short camera and geometry study per world. Sampling by elapsed time
// makes the paths usable in both interactive and frame-by-frame renders.
export const moments={
  jelly:{action:'Ripple',index:1,label:'Firmness',tap:'Tap gel to send a pulse'},
  cloud:{action:'Reveal',index:0,label:'Clouds'},
  geode:{action:'Bloom',index:0,label:'Growth',tap:'Tap a surface to plant quartz'},
  paper:{action:'Unfold',index:0,label:'Fold'}
}

export function touchWorld(scene,state,time,hit,record=()=>{}){
  if(!hit)return 'Tap a surface'
  if(scene.id==='geode'&&state.touches?.length===8)return 'Eight clusters planted. Undo or clear them in Shape.'
  record()
  const points=state.touches??=[]
  if(points.length===8)points.shift()
  points.push([...hit.point,time])
  if(scene.id==='geode'&&state.params[0]<.25)state.params[0]=.75
  return ''
}

const mix=(a,b,u)=>a+(b-a)*u
function smooth(x){
  return x<=0?0:x>=1?1:x*x*(3-2*x)
}
export function momentFrame(scene,state,t){
  const u=smooth(t/5.5),[x,y,z,yaw,pitch,fov]=scene.camera
  switch(scene.id){
    case 'paper':{
      const tilt=(1-u)*Math.PI*.5
      const rise=Math.sin(tilt),back=Math.cos(tilt)
      const radius=mix(scene.views[0][1],-z,u)
      state.camera=[x*u,y*u+rise*radius,-back*radius-(1-u),yaw*u,mix(-89,pitch,u),mix(scene.views[0][5],fov,u)]
      state.params[0]=90*smooth((t-.37)/4.6)
      break
    }
    case 'cloud':
      state.camera=[x+2-10*u,y+14-21*u,z-6+13*u,yaw-2+17*u,pitch-13+21*u,fov+5*u]
      state.params[0]=mix(35,8,smooth((t-.25)/4.85))
      break
    case 'geode':
      state.camera=[x-1.15+3.05*u,y+.35+.67*u,z-.9+2.7*u,yaw+3-11*u,pitch-5+8*u,fov]
      state.params[0]=1.14*smooth((t-.18)/4.68)
      break
    case 'jelly':
      state.camera=[x+2.1*u,y-.7*u,z+15.3*u,yaw-7*u,pitch+7*u,fov+17*u]
      break
  }
}

export function startMoment(scene,state,time){
  if(scene.id==='jelly'){
    state.touches=[[-3,1.5,-10,time],[5,3,0,time+1.05],[-6,5,5,time+2.35],[1,9,9,time+3.72]]
  }
  momentFrame(scene,state,0)
  return {start:time}
}

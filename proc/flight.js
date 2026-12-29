import {axes} from './camera.js'

export function flight(canvas,getCamera,changed){
  const keys=new Set(), points=new Map()
  const accepted=new Set('w a s d q e arrowup arrowleft arrowdown arrowright shift'.split(' '))
  const editing=target=>target.isContentEditable || target.closest?.('input,textarea,select,dialog')
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey){keys.clear();return}
    const key=e.key.toLowerCase()
    if(e.defaultPrevented||editing(e.target)||!accepted.has(key))return
    if(key!=='shift')e.preventDefault()
    keys.add(key)
    if(e.shiftKey)keys.add('shift')
  })
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
  window.addEventListener('blur',()=>{keys.clear();points.clear()})
  document.addEventListener('focusin',e=>{if(editing(e.target))keys.clear()})

  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
  function move(side,up,ahead,amount){
    if(!amount||!(side||up||ahead))return
    const camera=getCamera(), [right,,forward]=axes(camera)
    const delta=right.map((v,i)=>v*side+forward[i]*ahead+(i===1?up:0))
    const scale=amount/Math.max(1,Math.hypot(...delta))
    for(let i=0;i<3;i++)
      camera[i]=clamp(camera[i]+delta[i]*scale,i===1 ? .15:-150,i===1?90:150)
    changed()
  }
  function step(dt){
    const has=(k,arrow)=>keys.has(k)||keys.has(arrow)
    move(has('d','arrowright')-has('a','arrowleft'),keys.has('e')-keys.has('q'),
         has('w','arrowup')-has('s','arrowdown'),dt*(keys.has('shift')?20:6))
  }

  canvas.style.touchAction='none'
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||points.size===2)return
    points.set(e.pointerId,e)
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('lostpointercapture',e=>points.delete(e.pointerId))
  function distance(){
    const [a,b]=points.values()
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  }
  canvas.addEventListener('pointermove',e=>{
    const old=points.get(e.pointerId)
    if(!old)return
    const span=points.size===2?distance():null
    points.set(e.pointerId,e)
    if(span!==null)move(0,0,1,(distance()-span)*.045)
    else {
      const c=getCamera(), scale=c[5]/Math.min(canvas.clientWidth,canvas.clientHeight)
      c[3]=(c[3]+(old.clientX-e.clientX)*scale)%360
      c[4]=clamp(c[4]+(e.clientY-old.clientY)*scale,-89,89)
      changed()
    }
  })
  canvas.addEventListener('wheel',e=>{
    if(e.metaKey)return
    e.preventDefault()
    const pixels=e.deltaY*[1,16,canvas.clientHeight][e.deltaMode]
    move(0,0,1,clamp(-pixels*(e.ctrlKey ? .12:.018),-5,5))
  },{passive:false})
  return {step,keys}
}

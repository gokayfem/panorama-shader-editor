import {axes} from './camera.js'
import {finish} from './finish.js'
import {createRenderer} from './renderer.js'

const width=2048,height=1024,size=1024
const extent=1.12 // tangent of half the overscanned field of view
const fov=2*Math.atan(extent)*180/Math.PI
const views=[[0,0],[90,0],[180,0],[-90,0],[0,90],[0,-90]]
const rest=()=>new Promise(resolve=>setTimeout(resolve,0))

async function renderFaces(scene,state,time){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const renderer=createRenderer(canvas)
  const gl=canvas.getContext('webgl2')
  const faces=[]
  const [x,y,z,yaw]=state.camera
  try{
    renderer.load({...scene,finish:'#define PANORAMA 1\n'+(scene.finish??finish)})
    for(const [turn,pitch] of views){
      await rest()
      renderer.draw({...state,camera:[x,y,z,yaw+turn,pitch,fov]},time)
      const pixels=new Uint8Array(size*size*4)
      gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      if(gl.isContextLost())throw Error('Graphics context lost while rendering panorama.')
      // Stitch in local coordinates so the center longitude follows the current yaw.
      const [right,up,forward]=axes([0,0,0,turn,pitch])
      faces.push({right,up,forward,pixels})
    }
    return faces
  }finally{
    renderer.dispose()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

const dot=(a,x,y,z)=>a[0]*x+a[1]*y+a[2]*z

function sample(faces,x,y,z,rgb){
  rgb.fill(0)
  let total=0
  for(const {right,up,forward,pixels} of faces){
    const depth=dot(forward,x,y,z)
    if(depth<=0)continue
    const u=dot(right,x,y,z)/depth,v=dot(up,x,y,z)/depth
    const edge=Math.max(Math.abs(u),Math.abs(v))
    if(edge>=extent-.01)continue
    // Feather both sides of each seam and normalize where three faces meet.
    const t=Math.min(1,(extent-.01-edge)/.21)
    const weight=t*t*(3-2*t)
    total+=weight
    // readPixels starts at the bottom left. Sample between texel centers.
    const px=(1+u/extent)*size/2-.5, py=(1+v/extent)*size/2-.5
    const ix=Math.floor(px), iy=Math.floor(py), fx=px-ix, fy=py-iy
    for(let c=0;c<3;c++){
      const i=(iy*size+ix)*4+c,j=i+size*4
      const a=pixels[i]*(1-fx)+pixels[i+4]*fx
      const b=pixels[j]*(1-fx)+pixels[j+4]*fx
      rgb[c]+=weight*(a*(1-fy)+b*fy)
    }
  }
  for(let c=0;c<3;c++)rgb[c]/=total
}

export async function panorama(scene,state,time){
  const faces=await renderFaces(scene,{...state,params:state.params.slice()},time)
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height)
  const lon=Array.from({length:width},(_,x)=>((x+.5)/width-.5)*2*Math.PI)
  const sin=lon.map(Math.sin),cos=lon.map(Math.cos),rgb=[0,0,0]
  for(let y=0;y<height;y++){
    if(y%64===0)await rest()
    const lat=(.5-(y+.5)/height)*Math.PI
    const ring=Math.cos(lat),up=Math.sin(lat)
    for(let x=0;x<width;x++){
      sample(faces,ring*sin[x],up,ring*cos[x],rgb)
      const i=(y*width+x)*4
      for(let c=0;c<3;c++)image.data[i+c]=rgb[c]
      image.data[i+3]=255
    }
  }
  ctx.putImageData(image,0,0)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error('Cannot encode panorama.')
  return blob
}

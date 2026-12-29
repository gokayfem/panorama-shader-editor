import {projection,lighting} from './camera.js'
import {screenVS,sources,extract} from './shaders.js'
import {composite} from './finish.js'

export function createRenderer(canvas){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false})
  if(!gl)throw Error('WebGL 2 is unavailable. Enable graphics acceleration or try another browser.')
  const T=gl.TEXTURE_2D,F=gl.FRAMEBUFFER,R=gl.RENDERBUFFER
  const buffers=new Map(), baked=new Map()
  let mirrorFrame,staticIDs,staticShadows,shapeKey,bakedKey,layoutKey
  function clearGeometry(){
    for(const {vao,buffer} of baked.values()){
      gl.deleteVertexArray(vao)
      gl.deleteBuffer(buffer)
    }
    for(const buffer of buffers.values())gl.deleteBuffer(buffer)
    buffers.clear()
    baked.clear()
    bakedKey=shapeKey=null
  }
  let scene, programs={},targets={},width,height,shadowKey

  // A tiny reproducible noise lattice, generated once. No downloaded textures.
  const noiseMap=gl.createTexture()
  const lattice=new Uint8Array(32**3)
  let seed=0x643d89a1
  for(let i=0;i<lattice.length;i++){
    seed^=seed<<13; seed^=seed>>>17; seed^=seed<<5
    lattice[i]=seed>>>24
  }
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_3D,noiseMap)
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,32,32,32,0,gl.RED,gl.UNSIGNED_BYTE,lattice)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_3D)
  gl.activeTexture(gl.TEXTURE0)

  function compile(vs,fs,capture){
    const prog=gl.createProgram()
    try{
      for(const [kind,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const shader=gl.createShader(kind)
        gl.shaderSource(shader,code)
        gl.compileShader(shader)
        gl.attachShader(prog,shader)
        gl.deleteShader(shader)
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
          const labels=['Renderer','Shared','Geometry','Sky','Material','Finish','Parts']
          throw Error(gl.getShaderInfoLog(shader).replace(/\x00/g,'').replace(/(ERROR|WARNING): (\d+):(\d+):/g,
            (_,type,id,line)=>(labels[id]||'Shader')+' · line '+line+':'))
        }
      }
      if(capture)gl.transformFeedbackVaryings(prog,['engPos','engData'],gl.INTERLEAVED_ATTRIBS)
      gl.linkProgram(prog)
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
      const u={}
      for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++){
        const {name}=gl.getActiveUniform(prog,i)
        u[name.split('[')[0]]=gl.getUniformLocation(prog,name)
      }
      return {prog,u,vs,fs}
    }catch(e){gl.deleteProgram(prog);throw e}
  }
  function load(next){
    const s=sources(next),cache={}
    const stages={shadow:[s.vertex,s.depth],sky:[screenVS,s.sky],mesh:[s.vertex,s.fragment],
                  extract:[screenVS,extract],post:[screenVS,composite(next.finish)]}
    const fixed=new Set(next.staticGroups)
    if(fixed.size){
      const vs=s.vertex.replace('#version 300 es','#version 300 es\n#define ENG_CACHED')
      stages.cachedMesh=[vs,s.fragment]
      stages.cachedShadow=[vs,s.depth]
    }
    try{
      for(const [k,[vs,fs]] of Object.entries(stages)){
        const old=programs[k]
        cache[k]=old?.vs===vs&&old.fs===fs ? old : compile(vs,fs,k==='shadow')
      }
    }catch(e){
      for(const k in cache)if(cache[k]!==programs[k])gl.deleteProgram(cache[k].prog)
      throw e
    }
    for(const k in programs)if(cache[k]!==programs[k])gl.deleteProgram(programs[k].prog)
    const layout=JSON.stringify([next.groups,next.staticGroups])
    if(layout!==layoutKey||programs.shadow!==cache.shadow)clearGeometry()
    layoutKey=layout
    staticIDs=fixed
    staticShadows=next.groups.every(([id,,,,flags])=>(flags&1)||fixed.has(id))
    programs=cache
    scene=next
    mirrorFrame=shadowKey=null
  }
  // Only topology is stored on the CPU. Vertices and instance transforms live in GLSL.
  function grid(w,h,n=1){
    const key=[w,h,n].join(',')
    const compact=(w+1)*(h+1)*n<=65535 // 65535 itself is the primitive restart index.
    if(!buffers.has(key)){
      const indices=compact?new Uint16Array(w*h*6*n):new Uint32Array(w*h*6*n)
      let j=0
      for(let i=0;i<n;i++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const a=(i*(h+1)+y)*(w+1)+x,b=a+w+1
        indices.set([a,a+1,b,b,a+1,b+1],j)
        j+=6
      }
      const buffer=gl.createBuffer()
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
      buffers.set(key,buffer)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers.get(key))
    return compact?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT
  }
  // Capture model-space positions and data before applying interactive part edits.
  // Each instance occupies a consecutive range in one interleaved vertex buffer.
  function bake(u){
    gl.bindFramebuffer(F,null)
    gl.uniform1i(u.engEditCount,0)
    gl.enable(gl.RASTERIZER_DISCARD)
    for(const [id,w,h,n] of scene.groups){
      if(!staticIDs.has(id))continue
      const count=(w+1)*(h+1)
      if(!baked.has(id)){
        const vao=gl.createVertexArray(),buffer=gl.createBuffer()
        gl.bindVertexArray(vao)
        const type=grid(w,h,n)
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
        gl.bufferData(gl.ARRAY_BUFFER,count*n*24,gl.STATIC_COPY)
        for(let i=0;i<2;i++){
          gl.enableVertexAttribArray(i)
          gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)
        }
        gl.bindVertexArray(null)
        gl.bindBuffer(gl.ARRAY_BUFFER,null)
        baked.set(id,{vao,buffer,type})
      }
      gl.uniform2i(u.engGrid,w,h)
      gl.uniform1i(u.engGroup,id)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,baked.get(id).buffer)
      gl.beginTransformFeedback(gl.POINTS)
      gl.drawArraysInstanced(gl.POINTS,0,count,n)
      gl.endTransformFeedback()
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null)
    }
    gl.disable(gl.RASTERIZER_DISCARD)
  }
  function texture(w,h,depth,mips,gray=false){
    const t=gl.createTexture()
    gl.bindTexture(T,t)
    const levels=mips?Math.min(gray?2:6,1+Math.floor(Math.log2(Math.max(w,h)))):1
    gl.texStorage2D(T,levels,depth?gl.DEPTH_COMPONENT24:gray?gl.R8:gl.RGBA8,w,h)
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,axis,gl.CLAMP_TO_EDGE)
    gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
    gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    if(depth)gl.texParameteri(T,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
    return t
  }
  function target(w,h,kind){
    const fbo=gl.createFramebuffer(),rb=[]
    let tex=null
    gl.bindFramebuffer(F,fbo)
    function renderbuffer(format,attachment){
      const r=gl.createRenderbuffer()
      gl.bindRenderbuffer(R,r)
      if(kind==='msaa')gl.renderbufferStorageMultisample(R,4,format,w,h)
      else gl.renderbufferStorage(R,format,w,h)
      gl.framebufferRenderbuffer(F,attachment,R,r)
      rb.push(r)
    }
    if(kind==='msaa')renderbuffer(gl.RGBA8,gl.COLOR_ATTACHMENT0)
    else {
      const depth=kind==='shadow'
      tex=texture(w,h,depth,kind==='glow')
      gl.framebufferTexture2D(F,depth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,T,tex,0)
      if(depth){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
    }
    if(kind==='msaa'||kind==='mirror'||kind==='direct')renderbuffer(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT)
    let air=null
    if(kind==='glow'){
      air=texture(w,h,false,true,true)
      gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT1,T,air,0)
      gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])
    }
    if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Could not allocate render target '+kind)
    return {w,h,fbo,tex,rb,air}
  }
  function clearTargets(){
    for(const {tex,fbo,rb,air} of Object.values(targets)){
      if(air)gl.deleteTexture(air)
      gl.deleteTexture(tex)
      gl.deleteFramebuffer(fbo)
      rb.forEach(r=>gl.deleteRenderbuffer(r))
    }
    targets={}
  }
  function resize(w,h){
    if(width===w&&height===h)return
    clearTargets()
    mirrorFrame=shadowKey=null
    const aa=w*h<=3e6 && gl.getParameter(gl.MAX_SAMPLES)>=4
    targets.shadow=target(2048,2048,'shadow')
    targets.mirror=target(Math.ceil(w/2),Math.ceil(h/2),'mirror')
    if(aa)targets.msaa=target(w,h,'msaa')
    targets.raw=target(w,h,aa?'color':'direct')
    targets.glow=target(Math.ceil(w/4),Math.ceil(h/4),'glow')
    width=w;height=h
  }
  function start(t,depth){
    gl.bindFramebuffer(F,t?.fbo||null)
    gl.viewport(0,0,t?.w||width,t?.h||height)
    if(depth){
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)
      gl.clear(t===targets.shadow?gl.DEPTH_BUFFER_BIT:gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    }else gl.disable(gl.DEPTH_TEST)
  }
  function bind(unit,loc,tex){
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(T,tex)
    gl.uniform1i(loc,unit)
  }
  const touches=new Float32Array(32)
  function render(s,time,cursor){
    for(let i=0;i<8;i++){
      if(s.touches?.[i])touches.set(s.touches[i],i*4)
      else touches[4*i+3]=-1
    }
    const ids=s.edits?Object.keys(s.edits).slice(0,24).map(Number):[]
    const edits=ids.flatMap(id=>s.edits[id])
    if(!scene||gl.isContextLost())return
    resize(canvas.width,canvas.height)
    const view=projection(s.camera,width/height), mirror=projection(s.camera,width/height,true)
    const light=lighting(scene.sun,s.sun,scene.shadow)
    function use(name,cam=view){
      const {prog,u}=programs[name]
      gl.useProgram(prog)
      if(u.engNoise)gl.uniform1i(u.engNoise,2)
      if(u.uTouches)gl.uniform4fv(u.uTouches,touches)
      gl.uniform1f(u.uTime,time)
      gl.uniform1f(u.uSeed,s.seed)
      gl.uniform1f(u.uFog,s.fog)
      gl.uniform1fv(u.uP,s.params)
      gl.uniform3fv(u.uSun,light.sun)
      gl.uniform3fv(u.uEye,cam.eye)
      gl.uniform1f(u.engClay,s.style===6?s.mix:0)
      return u
    }
    // Wait for two matching draws to avoid rebaking during continuous slider drags.
    const shape=[s.seed,...s.params,...(s.touches||[])].join(',')
    if(!cursor&&staticIDs.size){
      if(shapeKey===shape&&bakedKey!==shape){
        bake(use('shadow'))
        bakedKey=shape
      }
      shapeKey=shape
    }
    function setup(name,cam,pass){
      const depth=pass===2
      const u=use(name,cam)
      gl.uniformMatrix4fv(u.engVP,false,depth?light.vp:cam.vp)
      gl.uniform1i(u.engPass,pass)
      gl.uniform1i(u.engSelected,s.selected||0)
      gl.uniform1i(u.engEditCount,ids.length)
      if(ids.length){
        gl.uniform1iv(u.engEditIDs,ids)
        gl.uniform4fv(u.engEdits,edits)
      }
      if(!depth){
        gl.uniformMatrix4fv(u.engLight,false,light.vp)
        gl.uniformMatrix4fv(u.engMirror,false,mirrorFrame?.vp??mirror.vp)
        gl.uniform1f(u.engShadowStep,2*scene.shadow/2048)
        if(u.engBehind)bind(4,u.engBehind,pass===0&&scene.transmission?targets.behind.tex:targets.glow.tex)
        bind(0,u.engShadow,targets.shadow.tex)
        bind(1,u.engRef,pass===1?targets.glow.tex:targets.mirror.tex)
      }
      return u
    }
    function mesh(cam,pass){
      const depth=pass===2
      const names=depth?['shadow','cachedShadow']:['mesh','cachedMesh']
      const ready={}
      let active
      for(const [id,w,h,n,flags] of scene.groups){
        if((depth&&(flags&1))||(pass===1&&(flags&2))||(pass===4&&(flags&4)))continue
        const entry=bakedKey===shape&&baked.get(id)
        const name=names[entry?1:0]
        if(active!==name){
          if(!ready[name])ready[name]=setup(name,cam,pass)
          else gl.useProgram(programs[name].prog)
          active=name
        }
        const u=ready[name]
        gl.uniform2i(u.engGrid,w,h)
        gl.uniform1i(u.engGroup,id)
        if(entry){
          gl.bindVertexArray(entry.vao)
          gl.drawElements(gl.TRIANGLES,w*h*6*n,entry.type,0)
          gl.bindVertexArray(null)
        }else{
          const type=grid(w,h)
          gl.drawElementsInstanced(gl.TRIANGLES,w*h*6,type,0,n)
        }
      }
    }
    const screen=()=>gl.drawArrays(gl.TRIANGLES,0,3)
    function world(target,cam,pass){
      start(target,true)
      mesh(cam,pass)
      const u=use('sky',cam)
      gl.uniformMatrix3fv(u.engRay,false,cam.ray)
      screen()
    }
    if(cursor){
      // Translate the viewport so the requested pixel lands in a 1x1 target.
      // Projection, clipping and depth testing remain identical to the main pass.
      const x=Math.min(width-1,Math.floor(cursor[0]*width))
      const y=height-1-Math.min(height-1,Math.floor(cursor[1]*height))
      targets.pick ||= target(1,1,'direct')
      start(targets.pick,true)
      gl.viewport(-x,-y,width,height)
      gl.clearColor(0,0,0,0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.disable(gl.DITHER)
      mesh(view,3)
      const rgba=new Uint8Array(4)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      gl.enable(gl.DITHER)
      start(null)
      const z=(rgba[2]+256*rgba[3])/128
      if(!z)return null
      const r=view.ray
      const point=view.eye.map((eye,i)=>eye+z*(r[i]*((2*x+1)/width-1)+r[i+3]*((2*y+1)/height-1)+r[i+6]))
      return {id:rgba[0]+256*rgba[1],point}
    }
    const key=[shape,s.sun,staticShadows?0:Math.floor(time*20),...ids,...edits].join(',')
    if(key!==shadowKey){
      start(targets.shadow,true)
      mesh(view,2)
      shadowKey=key
    }
    if(scene.water){
      // Between reflection captures, project the water into the previous
      // reflected view. Water normals and the main scene animate every frame.
      const look=[shape,s.sun,s.fog,s.style===6?s.mix:0,s.selected,...ids,...edits].join(',')
      const prev=mirrorFrame
      const moving=prev && s.camera.some((v,i)=>Math.abs(v-prev.camera[i])>
        (time===prev.time?0:i<3?Math.min(.18,s.camera[1]*.047):1.25))
      if(!prev||look!==prev.look||moving||time<prev.time||time-prev.time>=1/24||!staticIDs.size){
        mirrorFrame={look,time,camera:s.camera.slice(),vp:mirror.vp}
        world(targets.mirror,mirror,1)
      }
    }
    // Refract the back layer (terrain and embedded inclusions) through gel.
    if(scene.transmission){
      targets.behind ||= target(Math.ceil(width/2),Math.ceil(height/2),'direct')
      world(targets.behind,view,4)
    }
    world(targets.msaa||targets.raw,view,0)
    if(targets.msaa){
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,targets.raw.fbo)
      gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST)
    }
    start(targets.glow)
    const ex=use('extract')
    const medium=scene.revision===1?0:({tide:1,reef:2,dune:3}[scene.id]||0)
    bind(0,ex.engScene,targets.raw.tex)
    bind(1,ex.engShadow,targets.shadow.tex)
    gl.uniformMatrix3fv(ex.engRay,false,view.ray)
    gl.uniformMatrix4fv(ex.engLight,false,light.vp)
    gl.uniform1i(ex.engMedium,medium)
    screen()
    start(null)
    const u=use('post')
    bind(0,u.engScene,targets.raw.tex)
    bind(1,u.engGlow,targets.glow.tex)
    gl.generateMipmap(T)
    bind(3,u.engAir,targets.glow.air)
    if(medium)gl.generateMipmap(T)
    gl.uniform1i(u.engMedium,medium)
    gl.uniform1i(u.engStyle,s.style)
    gl.uniform1f(u.engMix,s.mix)
    gl.uniform1f(u.engExposure,s.exposure)
    gl.uniform1f(u.engBloom,s.bloom)
    screen()
  }
  function draw(s,time){render(s,time)}
  function hit(s,time,x,y){
    if(!scene?.parts||!(x>=0&&x<=1&&y>=0&&y<=1))return null
    return render(s,time,[x,y])||null
  }
  const pick=(...args)=>hit(...args)?.id||0
  return {load,draw,pick,hit,dispose(){
    clearTargets()
    gl.deleteTexture(noiseMap)
    for(const {prog} of Object.values(programs))gl.deleteProgram(prog)
    clearGeometry()
  }}
}

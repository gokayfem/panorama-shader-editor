import {projection,lighting} from './camera.js'
import {screenVS,sources,extract} from './shaders.js'
import {composite} from './finish.js'

export function createRenderer(canvas){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false})
  if(!gl)throw Error('WebGL 2 is unavailable. Enable graphics acceleration or try another browser.')
  const T=gl.TEXTURE_2D,F=gl.FRAMEBUFFER,R=gl.RENDERBUFFER
  const buffers=new Map()
  let scene, programs={},targets={},width,height,shadowKey

  function compile(vs,fs){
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
    try{
      for(const [k,[vs,fs]] of Object.entries(stages)){
        const old=programs[k]
        cache[k]=old?.vs===vs&&old.fs===fs ? old : compile(vs,fs)
      }
    }catch(e){
      for(const k in cache)if(cache[k]!==programs[k])gl.deleteProgram(cache[k].prog)
      throw e
    }
    for(const k in programs)if(cache[k]!==programs[k])gl.deleteProgram(programs[k].prog)
    programs=cache
    scene=next
    shadowKey=null
  }
  // Only topology is stored on the CPU. Vertices and instance transforms live in GLSL.
  function grid(w,h){
    const key=w+','+h
    if(!buffers.has(key)){
      const indices=new Uint32Array(w*h*6)
      let j=0
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const a=y*(w+1)+x,b=a+w+1
        indices.set([a,a+1,b,b,a+1,b+1],j)
        j+=6
      }
      const buffer=gl.createBuffer()
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
      buffers.set(key,buffer)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers.get(key))
  }
  function texture(w,h,depth,mips){
    const t=gl.createTexture()
    gl.bindTexture(T,t)
    const levels=mips?1+Math.floor(Math.log2(Math.max(w,h))):1
    gl.texStorage2D(T,levels,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h)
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
    if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Could not allocate render target '+kind)
    return {w,h,fbo,tex,rb}
  }
  function clearTargets(){
    for(const {tex,fbo,rb} of Object.values(targets)){
      gl.deleteTexture(tex)
      gl.deleteFramebuffer(fbo)
      rb.forEach(r=>gl.deleteRenderbuffer(r))
    }
    targets={}
  }
  function resize(w,h){
    if(width===w&&height===h)return
    clearTargets()
    shadowKey=null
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
      gl.clear(gl.DEPTH_BUFFER_BIT)
    }else gl.disable(gl.DEPTH_TEST)
  }
  function bind(unit,loc,tex){
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(T,tex)
    gl.uniform1i(loc,unit)
  }
  function render(s,time,cursor){
    const ids=s.edits?Object.keys(s.edits).slice(0,24).map(Number):[]
    const edits=ids.flatMap(id=>s.edits[id])
    if(!scene||gl.isContextLost())return
    resize(canvas.width,canvas.height)
    const view=projection(s.camera,width/height), mirror=projection(s.camera,width/height,true)
    const light=lighting(scene.sun,s.sun,scene.shadow)
    function use(name,cam=view){
      const {prog,u}=programs[name]
      gl.useProgram(prog)
      gl.uniform1f(u.uTime,time)
      gl.uniform1f(u.uSeed,s.seed)
      gl.uniform1f(u.uFog,s.fog)
      gl.uniform1fv(u.uP,s.params)
      gl.uniform3fv(u.uSun,light.sun)
      gl.uniform3fv(u.uEye,cam.eye)
      gl.uniform1f(u.engClay,s.style===6?s.mix:0)
      return u
    }
    function mesh(cam,pass){
      const depth=pass===2
      const u=use(depth?'shadow':'mesh',cam)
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
        gl.uniformMatrix4fv(u.engMirror,false,mirror.vp)
        gl.uniform1f(u.engShadowStep,2*scene.shadow/2048)
        bind(0,u.engShadow,targets.shadow.tex)
        bind(1,u.engRef,pass===1?targets.glow.tex:targets.mirror.tex)
      }
      for(const [id,w,h,n,flags] of scene.groups){
        if((depth&&(flags&1))||(pass===1&&(flags&2)))continue
        grid(w,h)
        gl.uniform2i(u.engGrid,w,h)
        gl.uniform1i(u.engGroup,id)
        gl.drawElementsInstanced(gl.TRIANGLES,w*h*6,gl.UNSIGNED_INT,0,n)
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
      return rgba[0]+256*rgba[1]
    }
    const key=[s.seed,s.sun,...s.params,Math.floor(time*20),...ids,...edits].join(',')
    if(key!==shadowKey){
      start(targets.shadow,true)
      mesh(view,2)
      shadowKey=key
    }
    if(scene.water)world(targets.mirror,mirror,1)
    world(targets.msaa||targets.raw,view,0)
    if(targets.msaa){
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,targets.raw.fbo)
      gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST)
    }
    start(targets.glow)
    bind(0,use('extract').engScene,targets.raw.tex)
    screen()
    start(null)
    const u=use('post')
    bind(0,u.engScene,targets.raw.tex)
    bind(1,u.engGlow,targets.glow.tex)
    gl.generateMipmap(T)
    gl.uniform1i(u.engStyle,s.style)
    gl.uniform1f(u.engMix,s.mix)
    gl.uniform1f(u.engExposure,s.exposure)
    gl.uniform1f(u.engBloom,s.bloom)
    screen()
  }
  function draw(s,time){render(s,time)}
  function pick(s,time,x,y){
    if(!scene?.parts||!(x>=0&&x<=1&&y>=0&&y<=1))return 0
    return render(s,time,[x,y])||0
  }
  return {load,draw,pick,dispose(){
    clearTargets()
    for(const {prog} of Object.values(programs))gl.deleteProgram(prog)
    for(const b of buffers.values())gl.deleteBuffer(b)
  }}
}

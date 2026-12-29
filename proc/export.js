// This function runs inside the standalone HTML with the modules below in scope.
function play({scene,state,time}){
  const byId=id=>document.getElementById(id)
  const status=byId('status'), canvas=byId('view'), pause=byId('pause'), toggle=byId('toggle')
  function error(e){
    status.hidden=false
    status.textContent=e.message
    byId('hud').hidden=true
  }
  document.title=scene.name
  byId('name').textContent=scene.name
  let renderer
  try{
    renderer=createRenderer(canvas)
    renderer.load(scene)
  }catch(e){return error(e)}

  const start=time, home=JSON.stringify(state), speed=state.speed??1
  const m=moments[scene.id],demo=byId('demo'),quick=byId('quick')
  let paused=!speed, dirty=true, previous, guided
  function stop(){
    if(!guided)return
    guided=null
    if(scene.id==='jelly')state.touches=state.touches.filter(p=>p[3]<=time)
    demo.textContent=m.action
  }
  if(m){
    const [name,min,max,,step]=scene.params[m.index]
    byId('field').hidden=false
    byId('knob').textContent=name
    Object.assign(quick,{min,max,step,value:state.params[m.index]})
    quick.oninput=()=>{
      stop()
      state.params[m.index]=quick.valueAsNumber
      dirty=true
    }
    demo.hidden=false
    demo.textContent=m.action
    demo.onclick=()=>{
      if(guided){stop();return}
      guided=startMoment(scene,state,time)
      paused=false
      label()
      demo.textContent='Stop'
    }
    if(m.tap){
      let click
      const cue=byId('cue')
      cue.textContent=m.tap
      canvas.onpointerdown=e=>click=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null
      canvas.onpointermove=e=>{
        if(click&&Math.hypot(e.clientX-click[0],e.clientY-click[1])>5)click=null
      }
      canvas.onpointercancel=()=>click=null
      canvas.onpointerup=e=>{
        if(!click)return
        click=null
        stop()
        const hit=renderer.hit(state,time,e.clientX/canvas.clientWidth,e.clientY/canvas.clientHeight)
        const msg=touchWorld(scene,state,time,hit)
        if(msg){cue.textContent=hit?'Eight clusters planted. Reset to restore saved crystals.':msg;return}
        cue.textContent=m.tap
        quick.value=state.params[m.index]
        paused=false
        label()
      }
    }
  }
  const controls=flight(canvas,()=>state.camera,()=>{stop();dirty=true})
  function label(){pause.textContent=paused?'Play':'Pause'}
  label()
  pause.onclick=()=>{paused=!paused;label()}
  byId('reset').onclick=()=>{
    stop()
    state=JSON.parse(home)
    if(m)quick.value=state.params[m.index]
    byId('cue').textContent=m?.tap||''
    time=start
    previous=undefined
    paused=!speed
    label()
    dirty=true
  }
  toggle.onclick=()=>{
    const hidden=document.body.classList.toggle('quiet')
    toggle.textContent=hidden?'Show':'Hide'
    toggle.setAttribute('aria-expanded',!hidden)
  }
  document.onkeydown=e=>{
    if(!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.key.toLowerCase()==='h')toggle.click()
  }
  function frame(now){
    const dt=Math.min(.1,(now-(previous??now))/1000)
    previous=now
    controls.step(dt)
    if(!paused)time+=dt*(speed||1)
    if(guided&&!paused){
      momentFrame(scene,state,time-guided.start)
      quick.value=state.params[m.index]
      if(time-guided.start>=5.5)stop()
    }
    const scale=Math.min(devicePixelRatio,2,Math.sqrt(2.7e6/(innerWidth*innerHeight)))
    const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale))
    if(w!==canvas.width||h!==canvas.height){
      canvas.width=w
      canvas.height=h
      dirty=true
    }
    if(dirty||!paused){
      try{renderer.draw(state,time)}catch(e){return error(e)}
      dirty=false
    }
    requestAnimationFrame(frame)
  }
  status.hidden=true
  byId('hud').hidden=false
  requestAnimationFrame(frame)
}

export async function exportViewer(scene,state,time=0){
  // Keep edited GLSL and names in inert JSON. Escape the HTML tag delimiter.
  const json=JSON.stringify({scene,state,time}).replace(/</g,'\\u003c')
  // Concatenate the editor's trusted ES modules in dependency order.
  const modules=['camera','shaders','finish','renderer','flight','moments']
  const runtime=await Promise.all(modules.map(async name=>{
    const response=await fetch(new URL('./'+name+'.js',import.meta.url))
    if(!response.ok)throw Error('Cannot load '+name+' for export.')
    const src=(await response.text()).replace(/^import .* from ['"]\.\/(\w+)\.js['"];?/gm,
      (line,dep)=>modules.includes(dep)?'':line)
    if(/^\s*import\s/m.test(src)||/<\/script/i.test(src))throw Error('Incompatible export module '+name)
    return src
  }))
  return new Blob([`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>World viewer</title>
<style>
body{margin:0;background:#16191e;color:white;font:14px system-ui}
canvas{position:fixed;width:100%;height:100%;cursor:grab}
canvas:active{cursor:grabbing}
#status,header,nav{position:fixed;left:50%;transform:translateX(-50%);background:#15181edb;border:1px solid #ffffff30;backdrop-filter:blur(18px);border-radius:18px}
#status,header{top:18px;text-align:center;padding:12px 20px;width:max-content;max-width:75vw;pointer-events:none}
strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
small{display:block;color:#d4d8df;margin-top:4px}
nav{display:flex;bottom:18px;padding:4px}
button{font:inherit;color:inherit;background:none;border:0;border-radius:13px;cursor:pointer;padding:11px 18px}
#demo,#cue{color:#ffe099}
#field:not([hidden]){display:flex;align-items:center;justify-content:center;gap:12px;margin-top:6px;font-size:12px}
#quick{width:105px;accent-color:#ffe099;pointer-events:auto}
@media(max-height:320px){#field:not([hidden]){display:none}}
@media(max-width:400px){button{padding:11px 12px}}
button:hover{background:#ffffff28}
.quiet header,.quiet nav>:not(#toggle){display:none}
.quiet nav{left:auto;right:18px;transform:none;opacity:.65}
@media(pointer:coarse){.keyboard{display:none}}
</style>
<canvas id="view" aria-label="Interactive 3D world"></canvas>
<div id="status" role="status">Opening world…</div>
<div id="hud" hidden>
<header><strong id="name"></strong><small id="cue"></small><small>Drag to look · Scroll or pinch to move</small><small class="keyboard">WASD to fly · Q down · E up · Shift to boost</small><label id="field" hidden><span id="knob"></span><input id="quick" type="range"></label></header>
<nav><button id="demo" hidden></button><button id="pause"></button><button id="reset">Reset</button><button id="toggle" aria-expanded="true" title="Toggle controls (H)">Hide</button></nav>
</div>
<script id="data" type="application/json">`,json,`</script>
<script type="module">
`,runtime.join('\n'), '\n',play.toString(),`
play(JSON.parse(document.getElementById('data').textContent))
</script>
</html>`],{type:'text/html;charset=utf-8'})
}

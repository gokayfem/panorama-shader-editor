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

  const start=time, home=state.camera.slice(), speed=state.speed??1
  let paused=!speed, dirty=true, previous
  const controls=flight(canvas,()=>state.camera,()=>{dirty=true})
  function label(){pause.textContent=paused?'Play':'Pause'}
  label()
  pause.onclick=()=>{paused=!paused;label()}
  byId('reset').onclick=()=>{
    state.camera=home.slice()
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
  const modules=['camera','shaders','finish','renderer','flight']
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
button:hover{background:#ffffff28}
.quiet header,.quiet nav>:not(#toggle){display:none}
.quiet nav{left:auto;right:18px;transform:none;opacity:.65}
@media(pointer:coarse){.keyboard{display:none}}
</style>
<canvas id="view" aria-label="Interactive 3D world"></canvas>
<div id="status" role="status">Opening world…</div>
<div id="hud" hidden>
<header><strong id="name"></strong><small>Drag to look · Scroll or pinch to move</small><small class="keyboard">WASD to fly · Q down · E up · Shift to boost</small></header>
<nav><button id="pause"></button><button id="reset">Reset</button><button id="toggle" aria-expanded="true" title="Toggle controls (H)">Hide</button></nav>
</div>
<script id="data" type="application/json">`,json,`</script>
<script type="module">
`,runtime.join('\n'), '\n',play.toString(),`
play(JSON.parse(document.getElementById('data').textContent))
</script>
</html>`],{type:'text/html;charset=utf-8'})
}

import {moments,touchWorld,momentFrame,startMoment} from './moments.js'
import {legacy} from './legacy.js'
import {worlds,defaults,partName} from './worlds.js'
import {looks} from './finish.js'
import {flight} from './flight.js'
import {createRenderer} from './renderer.js'
import {exportViewer} from './export.js'
import {panorama} from './panorama.js'
import {icon} from '../src/icons.js'

const $=id=>document.getElementById(id)
const canvas=$('view'), panel=$('panel'), strip=$('looks')
const stages={vertex:'Geometry',fragment:'Material',sky:'Sky',common:'Shared',finish:'Finish'}
const sessions=worlds.map(scene=>({
  scene,state:defaults(scene),time:0,view:0,undo:[],redo:[],draft:{}
}))
let renderer,active,state,world,tool='',stage='vertex',dirty=true,timer
let guided,quickEdit=false
const quick=$('quick')
function updateMoment(){
  const m=moments[active.scene.id]
  $('moment').hidden=!m||!!tool
  if(!m)return
  const [name,min,max,,step]=active.scene.params[m.index]
  Object.assign(quick,{min,max,step,value:state.params[m.index],ariaLabel:name})
  $('quick-name').textContent=m.label
  $('demo').innerHTML=icon(guided?'close':'play')+(guided?'Stop':m.action)
  $('demo').title=guided?'Stop here':'Play a short camera sequence'
}
function stopMoment(){
  if(!guided)return
  if(active.scene.id==='jelly')state.touches=state.touches.filter(h=>h[3]<=active.time)
  guided=null
  updateMoment()
}
$('demo').onclick=()=>{
  if(guided){stopMoment();return}
  record(true)
  $('toast').hidden=true
  active.view=0
  paused=false
  guided=startMoment(active.scene,state,active.time)
  updateMoment()
  update()
}
quick.oninput=()=>{
  const value=quick.valueAsNumber
  stopMoment()
  if(!quickEdit)record()
  quickEdit=true
  quick.value=state.params[moments[active.scene.id].index]=value
  dirty=true
}
quick.onblur=quick.onchange=()=>quickEdit=false

let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function toast(msg){
  $('toast').textContent=msg
  $('toast').hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>$('toast').hidden=true,3200)
}
function el(parent,tag,text='',cls=''){
  const node=document.createElement(tag)
  node.className=cls
  node.textContent=text
  parent.append(node)
  return node
}
function action(parent,text,key,fn,cls=''){
  const b=el(parent,'button',text,cls)
  if(key)b.insertAdjacentHTML('afterbegin',icon(key))
  b.onclick=fn
  return b
}
function pressed(b,v){b.setAttribute('aria-pressed',String(v))}
function preview(b,scene,style){
  const img=el(b,'img')
  img.alt=''
  img.src='proc/previews/'+scene.id+'-'+style+'.webp'
}
const styleKeys=['','gold','cyan','ink','riso','night','clay']
let sharedView
function update(){
  dirty=true
  // A copied URL reopens the active world and look. Private edits stay in the tab.
  const current=active.scene.id+'/'+state.style
  if(sharedView!==current){
    const url=new URL(location.href)
    url.searchParams.set('world',active.scene.id)
    if(state.style)url.searchParams.set('style',styleKeys[state.style])
    else url.searchParams.delete('style')
    window.history.replaceState(null,'',url)
    sharedView=current
  }
  $('undo').disabled=!active.undo.length
  $('redo').disabled=!active.redo.length
  $('pause').innerHTML=icon(paused?'play':'pause')
  for(const [i,b] of Array.from(strip.children).entries())pressed(b,state.style===i)
}
function choose(i){
  if(i!==state.style){record();state.style=i;update()}
  strip.children[i].scrollIntoView({block:'nearest',inline:'nearest'})
}
function open(i,entry=sessions[i]){
  try{renderer.load(entry.scene)}
  catch(e){if(!active)throw e;toast(e.message);return}
  stopMoment()
  world=i
  active=sessions[i]=entry
  state=active.state
  $('world-title').replaceChildren()
  el($('world-title'),'small','WORLD  '+String(i+1).padStart(2,'0')+'   /   '+String(worlds.length).padStart(2,'0'))
  el($('world-title'),'span',entry.scene.name)
  strip.replaceChildren()
  looks.forEach((name,j)=>{
    const b=action(strip,'',null,()=>choose(j))
    preview(b,entry.scene,j)
    el(b,'span',name)
    b.title=name+' ('+(j+1)+')'
  })
  show('')
  choose(state.style)
  const cue=moments[entry.scene.id]?.tap
  if(cue)toast(cue+'  ·  Pick to edit parts')
  else $('toast').hidden=true
  update()
}
function snapshot(){
  return {scene:active.scene,state:structuredClone(state)}
}
function record(camera=false){
  if(active.undo.length>=40)active.undo.shift()
  active.undo.push({...snapshot(),camera})
  active.redo.length=0
  update()
}
function history(back){
  const src=back?active.undo:active.redo,dst=back?active.redo:active.undo
  if(!src.length)return
  const next=src.at(-1)
  try{renderer.load(next.scene)}catch(e){toast(e.message);return}
  stopMoment()
  dst.push({...snapshot(),camera:next.camera})
  const {camera,selected}=state
  src.pop()
  Object.assign(active,{scene:next.scene,state:next.state})
  state=active.state
  if(!next.camera)state.camera=camera
  const removed=active.scene.id==='geode'&&selected>=5000&&!state.touches?.[selected-5000]
  state.selected=removed?0:selected
  update()
  show(tool)
}
function view(index){
  stopMoment()
  active.view=index
  state.camera=[active.scene.camera,...active.scene.views][index].slice()
  if(tool==='light')show('light')
  dirty=true
}
function toggle(key){show(tool===key?'':key)}
const titles={worlds:'Choose a world',shape:'Shape the world',part:'Edit a part',light:'Light & camera',
  code:'World shaders',export:'Export & save',about:'Atelier 3D'}
function show(key){
  if(key)stopMoment()
  tool=key
  updateMoment()
  $('toast').hidden=true
  if(key!=='part')state.selected=0
  dirty=true
  for(const b of $('rail').children)pressed(b,b.dataset.tool===key)
  panel.replaceChildren()
  panel.dataset.kind=key
  panel.hidden=!key
  if(!key)return
  const head=el(panel,'div','','panel-title')
  el(head,'h2',titles[key])
  action(head,'','close',()=>show('')).ariaLabel='Close panel'
  tools[key]()
  panel.scrollTop=0
  if(key==='worlds')panel.querySelector('.tile[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
}
const note=s=>el(panel,'p',s)
const wide=(name,key,fn)=>action(panel,name,key,fn,'wide')
function slider(name,v,min,max,step,fn,track=true){
  const label=el(panel,'label',name),out=el(label,'output',String(+v.toFixed(2)))
  const input=el(label,'input')
  Object.assign(input,{type:'range',min,max,step,value:v})
  input.ariaLabel=name
  let editing=false
  input.oninput=()=>{
    if(track&&!editing)record()
    editing=true
    out.textContent=input.value
    fn(input.valueAsNumber)
    dirty=true
  }
  input.onchange=input.onblur=()=>editing=false
}
// Pixel budget is local to the device and independent of project lighting.
let quality=1
const budgets=[1.15e6,3.69e6,8.2944e6]
const settings=[
  ['sun','Light rotation',-180,180,1],['fog','Atmosphere',0,2,.01],
  ['bloom','Bloom',0,1,.01],['exposure','Exposure',-2,2,.05],
  ['mix','Style blend',0,1,.01],['speed','Animation speed',.1,2,.1]
]
function pick(id){
  state.selected=id
  show('part')
}
const tools={
 worlds(){
   const grid=el(panel,'div','','world-grid')
   worlds.forEach((w,i)=>{
     const b=action(grid,'',null,()=>open(i),'tile')
     preview(b,w,0)
     el(b,'span',w.name)
     pressed(b,i===world)
   })
   note('Drag to look. Scroll or pinch to move. Use Pick to edit a structure.')
   const id=active.scene.id
   const reference=(label,key)=>wide(label,'worlds',()=>window.open('./panorama.html?world='+key,'_blank','noopener'))
   if(id==='lagoon'){
     reference('Sea bridges · 360°','undertow')
     reference('Castle · 360°','vesper')
   }else{
     reference('Painted worlds · 360°',['jelly','cloud','geode','paper'].includes(id)?'citrine':id)
   }
   wide('Controls & credits','look',()=>show('about'))
 },
 shape(){
   const w=active.scene
   if(moments[w.id]?.tap)note(moments[w.id].tap+'. Use Pick to move a part.')
   if(w.id==='geode'&&state.touches?.length)wide('Clear planted quartz','erase',()=>{
     record()
     state.touches=[]
     for(let id=5000;id<5008;id++)delete state.edits[id]
     show('shape')
   })
   w.params.forEach(([label,min,max,,step],i)=>{
     slider(label,state.params[i],min,max,step,v=>state.params[i]=v)
   })
   el(panel,'hr')
   slider('Layout seed',state.seed,0,999,1,v=>state.seed=v)
   wide('New variation','glow',()=>{record();state.seed=(state.seed+137)%1000;show('shape')})
   wide('Reset shape & seed','undo',()=>{
     record()
     state.seed=0
     state.params=defaults(w).params
     show('shape')
   })
 },
 part(){
   const id=state.selected,changed=Object.keys(state.edits)
   if(id){
     const value=state.edits[id]||[0,0,0,1]
     el(panel,'h3',partName(active.scene,id))
     if(changed.length>=24&&!state.edits[id]){
       note('Reset one edited part before adding another.')
     }else{
       if(value[3]){
         for(const [j,name] of ['Move X','Move Y','Move Z','Height ×'].entries()){
           slider(name,value[j],j===3?.2:-28,j===3?2:28,j===3?.01:.1,v=>{
             state.edits[id]=value
             value[j]=v
           })
         }
         wide('Hide part','look',()=>{record();state.edits[id]=[...value.slice(0,3),0];show('part')})
       }else note('Hidden. Reset this part to restore it or use Undo.')
       wide('Reset part','undo',()=>{record();delete state.edits[id];show('part')})
     }
   }else note('Click a structure in the scene. Its related pieces move together. Drag to look around it.')
   if(changed.length){
     el(panel,'hr')
     const select=el(panel,'select')
     select.ariaLabel='Edited parts'
     select.add(new Option('Edited parts · '+changed.length+' / 24',''))
     for(const k of changed)select.add(new Option(partName(active.scene,+k)+(state.edits[k][3]?'':' (hidden)'),k))
     select.onchange=()=>pick(+select.value)
   }
   if(id)note('Height scales from Y = 0. Edits use world axes. Structures can intersect.')
 },
 light(){
   const qualityMenu=el(panel,'select')
   qualityMenu.ariaLabel='Render resolution'
   for(const [i,name] of ['Performance · up to 1 MP','Balanced · up to 3.7 MP','Fine · up to 8.3 MP'].entries()){
     qualityMenu.add(new Option(name,i))
   }
   qualityMenu.value=quality
   qualityMenu.onchange=()=>{quality=+qualityMenu.value;dirty=true}
   note('Fine renders extra pixels for smoother edges. Lower the resolution for faster flight.')
   for(const [key,name,min,max,step] of settings){
     slider(name,state[key],min,max,step,v=>state[key]=v)
   }
   slider('Field of view',state.camera[5],25,100,1,v=>state.camera[5]=v,false)
   wide('Reset lighting','undo',()=>{
     record()
     const d=defaults(active.scene)
     for(const [key] of settings)state[key]=d[key]
     show('light')
   })
 },
 code(){
   const select=el(panel,'select')
   select.ariaLabel='Shader stage'
   for(const [key,name] of Object.entries(stages))select.add(new Option(name,key))
   select.value=stage
   select.onchange=()=>{stage=select.value;show('code')}
   note('GLSL ES 3.00 · ⌘/Ctrl + Enter to apply all drafts')
   const box=el(panel,'textarea')
   box.spellcheck=false
   box.ariaLabel='World shader source'
   box.value=active.draft[stage]??active.scene[stage]
   box.oninput=()=>active.draft[stage]=box.value
   const error=note('')
   error.id='error'
   error.role='status'
   function apply(){
     const next={...active.scene,...active.draft}
     setCachePolicy(next,world)
     try{
       renderer.load(next)
       record()
       active.scene=next
       active.draft={}
       error.textContent=''
       toast('Shaders applied')
     }catch(e){error.textContent=e.message}
   }
   box.onkeydown=e=>{
     if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();apply()}
   }
   const row=el(panel,'div','','row')
   action(row,'Reset stage',null,()=>{active.draft[stage]=box.value=worlds[world][stage];apply()})
   action(row,'Apply all','play',apply,'cream')
   note('Geometry returns a 3D position per grid vertex. g is the group and i the instance. Shape sliders map to uP[0], uP[1], …')
   const specs=el(panel,'details')
   el(specs,'summary','Draw groups & parameters')
   active.scene.groups.forEach(([id,x,y,n])=>el(specs,'div','Group '+id+' · '+x+' × '+y+' · '+n+' instances'))
   active.scene.params.forEach(([label],i)=>el(specs,'div','uP['+i+'] · '+label))
 },
 export(){
   wide('3D viewer · HTML','worlds',()=>save('html'))
   note('One offline file with geometry, shaders and flight controls.')
   wide('Current view · PNG','image',()=>save('png'))
   wide('360° panorama · PNG','worlds',()=>save('360'))
   el(panel,'hr')
   wide('Save project · JSON','save',()=>save('json'))
   wide('Open project','folder',()=>$('import').click())
   note('Saves the active world and applied shader source. Only open trusted projects. They run code on your GPU.')
 },
 about(){
   note('Drag to turn. WASD or arrows fly. Q descends, E climbs, Shift boosts. Scroll or pinch to fly forward and back. Use Pick to edit geometry.')
   note('V cycles viewpoints. 0 returns home. Space pauses animation. H hides controls. Keys 1–7 change style. Esc closes panels.')
   note('All geometry, materials and skies are generated by shaders. Fly through surfaces freely. Use Export to keep edits after closing the page.')
   const a=el(panel,'a','Source and reference art ↗')
   a.href='https://github.com/gokayfem/panorama-shader-editor'
   a.target='_blank';a.rel='noopener'
 }
}

function clean(visible){
  show('')
  $('hud').hidden=!visible
  $('show').hidden=visible
}
for(const b of document.querySelectorAll('[data-icon]'))b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon))
for(const [key,name,symbol] of [
  ['worlds','Worlds','worlds'],['shape','Shape','style'],['part','Pick','center'],
  ['light','Light','light'],['code','Code','code']
]){
  action($('rail'),name,symbol,()=>toggle(key)).dataset.tool=key
}
$('undo').onclick=()=>history(true)
$('redo').onclick=()=>history(false)
$('brand').onclick=()=>toggle('about')
$('export').onclick=()=>toggle('export')
$('world-title').onclick=()=>toggle('worlds')
$('prev').onclick=()=>open((world+worlds.length-1)%worlds.length)
$('next').onclick=()=>open((world+1)%worlds.length)
$('pause').onclick=()=>{paused=!paused;update()}
$('angle').onclick=()=>view((active.view+1)%3)
$('home').onclick=()=>view(0)
$('show').onclick=()=>clean(true)
$('hide').onclick=()=>clean(false)
const controls=flight(canvas,()=>state?.camera||worlds[0].camera.slice(),()=>{stopMoment();dirty=true})
for(const [key,title,glyph] of [
  ['q','Down','−'],['w','Forward','↑'],['e','Up','+'],
  ['a','Left','←'],['s','Back','↓'],['d','Right','→']
]){
  const b=el($('pad'),'button',glyph)
  b.title=b.ariaLabel=title
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);controls.keys.add(key)}
  b.onlostpointercapture=()=>controls.keys.delete(key)
}
let click
canvas.onpointerdown=e=>{
  document.activeElement?.blur()
  click=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null
}
canvas.onpointermove=e=>{
  if(click&&Math.hypot(e.clientX-click[0],e.clientY-click[1])>5)click=null
}
canvas.onpointerup=e=>{
  if(!click||!active)return
  click=null
  const gesture=moments[active.scene.id]?.tap&&(!tool||tool==='shape')
  if(!gesture&&$('hud').hidden)return
  stopMoment()
  const hit=renderer.hit(state,active.time,e.clientX/canvas.clientWidth,e.clientY/canvas.clientHeight)
  if(gesture){
    const error=touchWorld(active.scene,state,active.time,hit,record)
    if(error){toast(error);return}
    paused=false
    if(tool==='shape')show(tool)
    updateMoment()
    update()
    $('toast').hidden=true
    return
  }
  const id=hit?.id
  if(id)pick(id)
  else if(tool==='part')pick(0)
  else if(tool)show('')
}
canvas.onpointercancel=()=>click=null
window.addEventListener('keydown',e=>{
  if(!active||e.repeat)return
  const k=e.key.toLowerCase()
  if(k==='escape'){stopMoment();clean(true);return}
  if(e.target.matches('textarea'))return
  if(e.metaKey||e.ctrlKey){
    if(k==='z'){e.preventDefault();history(!e.shiftKey)}
    return
  }
  if(e.altKey||e.target.matches('input,select'))return
  if(k==='0')view(0)
  else if(k==='v')$('angle').click()
  else if(k==='h')clean($('hud').hidden)
  else if(k===' '&&!e.target.matches('button'))$('pause').click()
  else if(+k>=1&&+k<=looks.length)choose(+k-1)
  else return
  e.preventDefault()
})

async function save(kind){
  const {scene,state:s}=snapshot()
  const time=active.time
  s.selected=0
  try{
    let blob
    if(kind==='html')blob=await exportViewer(scene,{...s,speed:paused?0:s.speed},time)
    if(kind==='json'){
      const code=Object.fromEntries(Object.keys(stages).map(k=>[k,scene[k]]))
      const data={format:'atelier3d-v1',revision:scene.revision??2,world:scene.id,state:s,code,time,paused}
      blob=new Blob([JSON.stringify(data)],{type:'application/json'})
    }
    if(kind==='png'){
      renderer.draw(s,time)
      blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
      dirty=true
    }
    if(kind==='360'){
      toast('Rendering six directions…')
      blob=await panorama(scene,s,time)
    }
    if(!blob)throw Error('Could not export this world.')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=scene.id+(kind==='360'?'-360.png':'.'+kind)
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    toast('Exported '+a.download)
  }catch(e){toast(e.message)}
}

function setCachePolicy(scene,i){
  const base=worlds[i]
  // User geometry may depend on the camera or animate any group.
  scene.staticGroups=scene.vertex===base.vertex && scene.common===base.common ? base.staticGroups : []
}
function loadProject(data){
  const i=worlds.findIndex(w=>w.id===data?.world)
  function check(ok){if(!ok)throw Error('Invalid Atelier 3D project')}
  function number(v,min,max){check(Number.isFinite(v)&&v>=min&&v<=max);return v}
  check(i>=0&&data.format==='atelier3d-v1')
  const scene={...worlds[i]},s=defaults(scene),v=data.state
  if((data.revision??1)===1)Object.assign(scene,legacy[scene.id],{revision:1})
  for(const k of Object.keys(stages)){
    check(typeof data.code[k]==='string'&&data.code[k].length<=250000)
    scene[k]=data.code[k]
  }
  setCachePolicy(scene,i)
  s.params=scene.params.map(([,min,max],j)=>number(v.params[j],min,max))
  for(const [k,,min,max] of settings)s[k]=number(v[k],min,max)
  s.seed=number(v.seed,0,999)
  s.style=number(v.style,0,looks.length-1)
  check(Number.isInteger(s.seed)&&Number.isInteger(s.style))
  s.camera=[[-150,150],[.15,90],[-150,150],[-360,360],[-89,89],[25,100]]
    .map(([a,b],j)=>number(v.camera[j],a,b))
  if(v.touches!==undefined){
    check(!!moments[scene.id]?.tap&&Array.isArray(v.touches)&&v.touches.length<=8)
    s.touches=v.touches.map(h=>{
      check(Array.isArray(h)&&h.length===4)
      return h.map((n,j)=>j===3?number(n,0,1e9):number(n,-1e5,1e5))
    })
  }
  const entries=Object.entries(v.edits)
  check(entries.length<=24)
  for(const [key,a] of entries){
    check(/^\d{4}$/.test(key)&&+key>=1000&&+key<(scene.labels.length+1)*1000&&Array.isArray(a)&&a.length===4)
    s.edits[key]=a.map((n,j)=>j===3?number(n,0,2):number(n,-28,28))
  }
  const entry={scene,state:s,time:number(data.time,0,1e9),view:0,undo:[],redo:[],draft:{}}
  open(i,entry)
  if(active===entry){paused=data.paused===true;update();toast('Project opened')}
}
$('import').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try{
    if(file.size>3e6)throw Error('Project too large')
    loadProject(JSON.parse(await file.text()))
  }catch(error){toast(error.message)}
}

let last,contextLost=false
function render(now){
  const dt=Math.min(.075,(now-(last??now))/1000)
  last=now
  controls.step(dt)
  if(!paused)active.time+=dt*state.speed
  if(guided&&!paused){
    const t=active.time-guided.start
    momentFrame(active.scene,state,t)
    quick.value=state.params[moments[active.scene.id].index]
    if(t>=5.5)stopMoment()
  }
  const scale=Math.min(quality===2?Math.max(2,devicePixelRatio):devicePixelRatio,
    4096/Math.max(innerWidth,innerHeight),Math.sqrt(budgets[quality]/(innerWidth*innerHeight)))
  const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale))
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true}
  if(!contextLost&&(dirty||!paused)){
    renderer.draw(state,active.time)
    const heading=(Math.round(state.camera[3])+360)%360
    const text=String(heading).padStart(3,'0')+'°  ·  '+state.camera[1].toFixed(1)+' m'
    if($('bearing').textContent!==text)$('bearing').textContent=text
    dirty=false
  }
}
function frame(now){
  try{render(now);requestAnimationFrame(frame)}catch(e){failure(e)}
}
function failure(e){
  $('loading').hidden=false
  $('loading').textContent=e.message
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  contextLost=true
  toast('Graphics interrupted. Waiting for recovery…')
})
canvas.addEventListener('webglcontextrestored',()=>{
  try{
    renderer=createRenderer(canvas)
    renderer.load(active.scene)
    contextLost=false;dirty=true
  }catch(e){failure(e)}
})
try{
  renderer=createRenderer(canvas)
  const params=new URLSearchParams(location.search)
  const i=Math.max(0,worlds.findIndex(w=>w.id===params.get('world')))
  sessions[i].state.style=Math.max(0,styleKeys.indexOf(params.get('style')))
  open(i)
  $('loading').hidden=true
  requestAnimationFrame(frame)
  if(!moments[active.scene.id]&&!matchMedia('(pointer:coarse)').matches)toast('Drag to look  ·  WASD to fly  ·  Click a structure to edit')
}catch(e){$('hud').inert=true;failure(e)}

import {createEngine} from './engine.js'
import {styles} from './styles.js'
import {worlds,camera,defaults,customIndex} from './worlds.js'
import {exportViewer} from './export.js'
import {icon} from './icons.js'

const $ = id => document.getElementById(id)
const canvas = $('view'), panel = $('panel'), looks = $('looks')
const clamp = (v,min,max) => Math.max(min,Math.min(max,v))
const wrap = a => (a % 360 + 360) % 360
const pressed = (b,v) => b.setAttribute('aria-pressed',String(v))
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let engine, scene, state, activePanel, tour=false, serial=0, timer, dirty=true
let undo=[], redo=[]
const brush = {mode:'glow',radius:11,strength:.65}
const scenes = []
const pointers = new Map()
let gesture=null

function message(text) {
  $('toast').hidden=false
  $('toast').textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>$('toast').hidden=true,3500)
}
function element(parent,type,text='',cls='') {
  const el=document.createElement(type)
  el.textContent=text
  el.className=cls
  parent.append(el)
  return el
}
function action(parent,title,key,fn,cls='') {
  const b=element(parent,'button',title,cls)
  if(key) b.insertAdjacentHTML('afterbegin',icon(key))
  b.onclick=fn
  return b
}
function image(src) {
  return new Promise((resolve,reject)=>{
    const im=new Image()
    im.onload=()=>resolve(im)
    im.onerror=()=>reject(Error('Could not open image'))
    im.src=src
  })
}

function fresh(i) {
  const s=defaults(i)
  if(reduced) s.motion=0
  return {state:s,index:0,codes:styles.map(v=>v.code),drafts:{},mask:null}
}
async function openWorld(i,project=null,custom=null) {
  const ticket=++serial
  const w=custom||worlds[i]
  $('loading').hidden=false
  $('loading').textContent='Opening '+w.name+'…'
  stopTour()
  try {
    const [photo,depth]=await Promise.all([
      w.photo||image('assets/'+w.id+'.webp'),
      i===customIndex?w.depth:image('assets/'+w.id+'-depth.png')
    ])
    if (ticket!==serial) return
    finishStroke()
    pointers.clear()
    const previous=worlds[i]
    worlds[i]=w
    const next=project||(!custom && scenes[i])||fresh(i)
    try {
      engine.setCode(next.codes[next.index])
      engine.setWorld(photo,depth)
    } catch(e) {
      if(previous) worlds[i]=previous
      else worlds.pop()
      if(scene) engine.setCode(scene.codes[scene.index])
      throw e
    }
    if(scene) {scene.photo=null; scene.depth=null}
    scene=scenes[i]=next
    Object.assign(scene,{photo,depth})
    state=scene.state
    state.shaderId=w.shaderId??i
    state.original=false
    engine.setMask(scene.mask)
    undo=[]; redo=[]
    $('world-title').replaceChildren()
    element($('world-title'),'small',i===customIndex?'LOCAL PANORAMA':'WORLD   0'+(i+1)+'   /   0'+customIndex)
    element($('world-title'),'span',w.name)
    openPanel('')
    buildLooks()
    if(w.photo&&!w.thumbs)customPreviews(w,ticket)
    update()
    $('loading').hidden=true
    $('hud').inert=false
  } catch(e) {
    if(ticket!==serial)return
    if(scene){$('loading').hidden=true;message(e.message)}
    else $('loading').textContent=e.message+'. Reload to try again.'
  }
}

// Masks and code arrays are replaced on edit, so history can share unchanged buffers.
function snapshot(){
  return {state:{...state},index:scene.index,codes:scene.codes,mask:scene.mask}
}
function record(before=snapshot()){
  undo.push(before)
  if(undo.length>30) undo.shift()
  redo=[]
  state.original=false
  update()
}
function history(back) {
  finishStroke()
  const from=back?undo:redo, to=back?redo:undo
  if(!from.length)return
  const v=from.at(-1)
  engine.setCode(v.codes[v.index])
  engine.setMask(v.mask)
  from.pop(); to.push(snapshot())
  // Keep the current viewpoint for a stable comparison.
  const {yaw,pitch,fov}=state
  Object.assign(scene,v)
  state=scene.state={...v.state,yaw,pitch,fov,original:false}
  update()
  if(activePanel) openPanel(activePanel)
}
function update(){
  dirty=true
  $('undo').disabled=!undo.length
  $('redo').disabled=!redo.length
  pressed($('compare'),state.original)
  $('rail').querySelector('[data-tool=brush]').classList.toggle('local',state.local)
  for(const [i,b] of Array.from(looks.children).entries()){
    pressed(b,i===scene.index&&!state.original)
    b.lastChild.textContent=styles[i].name+(scene.codes[i]!==styles[i].code?' *':'')
  }
}
function choose(i){
  finishStroke()
  try{engine.setCode(scene.codes[i])}catch(e){message(e.message);return}
  if(i!==scene.index)record()
  state.original=false
  scene.index=i
  if(state.local && activePanel!=='brush')message('Style limited to painted area · Change in Brush')
  update()
  looks.children[i].scrollIntoView({block:'nearest',inline:'nearest'})
  if(activePanel==='code'||activePanel==='light')openPanel(activePanel)
}
function thumb(parent,w,style){
  const img=element(parent,'img')
  img.alt=''
  if(w.photo) {
    // Sample the user's own world, never use another scene as its preview.
    img.src=w.thumbs?.[style]||w.photo.src
  } else img.src='assets/previews/'+w.id+'-'+style+'.webp'
}
function buildLooks(){
  looks.replaceChildren()
  styles.forEach((style,i)=>{
    const b=action(looks,'',null,()=>choose(i))
    thumb(b,worlds[state.world],style.id)
    element(b,'span',style.name)
    b.title=style.name+' ('+(i+1)+')'
  })
  looks.children[scene.index].scrollIntoView({block:'nearest',inline:'nearest'})
}

async function customPreviews(w,ticket){
  const out=document.createElement('canvas')
  out.width=280
  out.height=156
  let renderer
  try{
    renderer=createEngine(out)
    const photo=document.createElement('canvas')
    photo.width=Math.min(1024,w.photo.width)
    photo.height=photo.width/2
    photo.getContext('2d').drawImage(w.photo,0,0,photo.width,photo.height)
    renderer.setWorld(photo,null)
    const urls={}
    for(const [i,style] of styles.entries()){
      await new Promise(resolve=>setTimeout(resolve,50))
      if(ticket!==serial)return
      renderer.setCode(style.code)
      renderer.draw(defaults(customIndex),0)
      urls[style.id]=out.toDataURL('image/jpeg',.88)
      looks.children[i].firstChild.src=urls[style.id]
    }
    w.thumbs=urls
  }catch{ /* Previews are optional on devices with limited WebGL memory. */ }
  finally{
    renderer?.dispose()
    out.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

const titles={worlds:'Choose a world',light:'Tune the world',brush:'Paint the world',code:'Fragment shader',export:'Export & save',about:'Atelier 360°'}
function togglePanel(key){openPanel(activePanel===key?'':key)}
function openPanel(key) {
  finishStroke()
  activePanel=key
  if(key==='brush'){stopTour();if(!state.local && brush.mode==='style')brush.mode='glow'}
  canvas.classList.toggle('paint',key==='brush'&&brush.mode!=='look')
  $('cursor').hidden=true
  for(const b of $('rail').children)pressed(b,b.dataset.tool===key)
  panel.replaceChildren()
  panel.hidden=!key
  panel.dataset.kind=key
  if(!key)return
  const head=element(panel,'div','','panel-title')
  element(head,'h2',titles[key])
  const close=action(head,'','close',()=>openPanel(''))
  close.ariaLabel='Close panel'
  panels[key]()
  panel.scrollTop=0
}
const note=text=>element(panel,'p',text)
const wide=(title,key,fn)=>action(panel,title,key,fn,'wide')
const percent=v=>Math.round(v*100)+'%'
function slider(title,key,min=0,max=1,step=.01,format=percent,obj=state){
  const label=element(panel,'label',title)
  const value=element(label,'output',format(obj[key]))
  const input=element(label,'input')
  Object.assign(input,{type:'range',min,max,step,value:obj[key]})
  input.setAttribute('aria-label',title)
  input.dataset.key=key
  let editing=false
  input.oninput=()=>{
    if(!editing && obj===state)record()
    editing=true
    obj[key]=input.valueAsNumber
    value.textContent=format(obj[key])
    dirty=true
  }
  input.onchange=input.onblur=()=>editing=false
}
const panels={
 worlds(){
   const grid=element(panel,'div','','world-grid')
   worlds.forEach((w,i)=>{
     const b=action(grid,'',null,()=>i===state.world?openPanel(''):openWorld(i),'tile')
     if(w.photo){const el=element(b,'img');el.src=w.photo.src;el.alt=''}
     else thumb(b,w,'original')
     element(b,'span',w.name)
     pressed(b,i===state.world)
   })
   if(state.world!==customIndex){
     const id=worlds[state.world].id
     const open3D=key=>window.open('./?world='+key,'_blank','noopener')
     wide('Explore in 3D','worlds',()=>open3D(id))
     if(id==='undertow'||id==='vesper')wide('Lagoon · 3D','worlds',()=>open3D('lagoon'))
   }
   wide('Open 2:1 panorama','plus',()=>$('upload').click())
   if(state.world===customIndex)wide('Open depth map','plus',()=>$('depth-upload').click())
   note('Local JPEG, PNG or WebP. Files stay in your browser. Save a project before replacing your local world.')
 },
 light(){
   slider(styles[scene.index].name+' · '+styles[scene.index].tune,'detail')
   slider('Style blend','mix')
   slider('Exposure','exposure',-2,2,.01,v=>v.toFixed(2)+' EV')
   slider('Particles','motion')
   if(scene.depth){
     element(panel,'hr')
     slider('Distant haze','fog')
     slider('Surface relief','relief')
     slider('Light direction','light',-180,180,1,v=>v+'°')
     slider('Parallax','depth')
     slider('Lean sideways','offsetX',-1,1)
     slider('Lean vertically','offsetY',-1,1)
     note('Shift-drag to lean. Depth is estimated.')
   }else note('Add a near-white depth map in Worlds to enable relief, haze and parallax.')
   wide('Reset adjustments','undo',()=>{
     record()
     const {yaw,pitch,fov,local}=state
     Object.assign(state,fresh(state.world).state,{yaw,pitch,fov,local})
     openPanel('light')
   })
 },
 brush(){
   const modes=element(panel,'div','','row modes')
   for(const key of ['style','glow','mist','erase','look']) {
     const b=action(modes,key[0].toUpperCase()+key.slice(1),key,()=>enableBrush(key))
     pressed(b,key===brush.mode)
   }
   const scope=wide(state.local?'Style area · Painted':'Style area · Entire world','style',()=>{
     if(!state.local)return enableBrush('style')
     record()
     state.local=false
     if(brush.mode==='style')brush.mode='look'
     openPanel('brush')
   })
   pressed(scope,state.local)
   slider('Radius','radius',1,28,.5,v=>v+'°',brush)
   slider('Strength','strength',.05,1,.01,percent,brush)
   note((state.local?'Paint to reveal the selected style. Change styles to reuse the painted area. ':'Choose Style to apply a look by hand. ')+'Select Look or right-drag to turn.')
   wide('Clear paint','erase',()=>{record();scene.mask=null;engine.setMask(null)})
 },
 code(){
   const i=scene.index
   note(styles[i].name+' · GLSL ES 3.00 · ⌘/Ctrl + Enter to apply')
   const box=element(panel,'textarea')
   box.spellcheck=false
   box.ariaLabel='Editable style GLSL'
   box.value=scene.drafts[i]??scene.codes[i]
   box.oninput=()=>{scene.drafts[i]=box.value}
   const error=note('')
   error.id='error';error.role='status'
   const apply=code=>{
     try{
       engine.setCode(code)
       record()
       scene.codes=scene.codes.slice()
       scene.codes[i]=box.value=code
       delete scene.drafts[i]
       error.textContent=''
       update()
       message('Shader applied')
     }catch(e){error.textContent=e.message}
   }
   box.onkeydown=e=>{
     if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();apply(box.value)}
   }
   const row=element(panel,'div','','row')
   action(row,'Restore preset',null,()=>apply(styles[i].code))
   action(row,'Apply','play',()=>apply(box.value),'cream')
   note('Return sRGB color. dir is a unit direction, nearDepth runs from 0 (far) to 1 (near). Use sampleColor(dir), sampleDepth(dir) and uTime in seconds. The first Tune slider sets uDetail (0–1).')
 },
 export(){
   wide('Interactive HTML','worlds',()=>save('html'))
   note('A standalone 360° viewer with textures, paint and shader included.')
   wide('Current view · PNG','image',()=>save('png'))
   wide('360° panorama · PNG','worlds',()=>save('sphere'))
   note('Full 2:1 sphere from its center, up to 4096 pixels wide.')
   wide('Fragment shader · GLSL','code',()=>save('frag'))
   element(panel,'hr')
   wide('Save project · JSON','save',()=>save('json'))
   wide('Open project','folder',()=>$('import').click())
   note('Projects store the active world and applied edits. Only open trusted projects. They run shader code on your GPU.')
 },
 about(){
   note('Drag to turn. Pinch or scroll to zoom. Shift-drag to lean. Select a style along the bottom or use keys 1–8.')
   note('Arrow keys turn, + and − zoom, 0 resets the view. Space starts a tour, B compares the source, H hides controls, Esc returns.')
   note('Worlds keep their edits while the page stays open. Export a JSON project to keep a world for later.')
   note('New paintings generated with Seedream 5.5. Panoramas generated with Sperid Labs Iris360 Pro on fal. Depth Anything V2 estimates relief from one viewpoint.')
   const a=element(panel,'a','View on GitHub ↗')
   a.href='https://github.com/gokayfem/panorama-shader-editor';a.target='_blank';a.rel='noopener'
 }
}

function enableBrush(key){
  if(key==='style'){
    if(!state.local||scene.index===0){
      record()
      state.local=true
      if(scene.index===0&&scene.codes[0]===styles[0].code){
        const i=styles.findIndex(s=>s.id==='gold')
        engine.setCode(scene.codes[i])
        scene.index=i
      }
    }
    update()
  }
  brush.mode=key
  openPanel('brush')
}

function setTour(on){
  tour=on
  $('tour').innerHTML=icon(on?'pause':'play')
  pressed($('tour'),on)
}
function stopTour(){setTour(false)}
function turn(dx,dy){
  state.yaw=wrap(state.yaw+dx)
  state.pitch=clamp(state.pitch+dy,-90,90)
  dirty=true
}
function zoom(factor){state.fov=clamp(state.fov*factor,24,114);dirty=true}
function size(){
  return canvas.clientHeight*Math.tan(brush.radius*Math.PI/180)/Math.tan(state.fov*Math.PI/360)
}
function stamp(x,y){
  engine.paint(state,x/canvas.clientWidth,y/canvas.clientHeight,brush.mode,brush.radius,brush.strength)
  dirty=true
}
function finishStroke(){
  if(gesture==='paint')scene.mask=engine.getMask()
  gesture=null
}
function distance(){
  const [a,b]=pointers.values()
  return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
  if(!state)return
  document.activeElement?.blur()
  stopTour()
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pointers.size>1){finishStroke();gesture='pinch';return}
  if(e.shiftKey && scene.depth){
    record()
    gesture='lean'
  }else if(canvas.classList.contains('paint') && e.button===0){
    record()
    if(brush.mode==='style')state.local=true
    gesture='paint'
    stamp(e.clientX,e.clientY)
  }else gesture='turn'
}
canvas.onpointermove=e=>{
  if(!state)return
  const x=e.clientX,y=e.clientY
  const cursor=$('cursor')
  cursor.hidden=e.pointerType==='touch'||!canvas.classList.contains('paint')||!!(e.buttons&2)
  if(!cursor.hidden)Object.assign(cursor.style,{left:x+'px',top:y+'px',width:size()+'px'})
  const prev=pointers.get(e.pointerId)
  if(!prev)return
  const dx=x-prev.x,dy=y-prev.y
  const span=pointers.size>=2?distance():1
  pointers.set(e.pointerId,{x,y})
  if(gesture==='pinch'&&pointers.size>=2)zoom(span/distance())
  if(gesture==='paint'){
    const steps=clamp(Math.ceil(Math.hypot(dx,dy)/Math.max(2,size()*.18)),1,20)
    for(let i=1;i<=steps;i++)stamp(prev.x+dx*i/steps,prev.y+dy*i/steps)
  }
  if(gesture==='turn'){
    const scale=state.fov/canvas.clientHeight
    turn(-dx*scale,dy*scale)
  }
  if(gesture==='lean'){
    state.offsetX=clamp(state.offsetX+dx/210,-1,1)
    state.offsetY=clamp(state.offsetY-dy/210,-1,1)
    dirty=true
  }
}
canvas.onpointerleave=()=>$('cursor').hidden=true
canvas.onlostpointercapture=e=>{
  pointers.delete(e.pointerId)
  if(!pointers.size){
    const sync=(gesture==='lean'&&activePanel==='light')||(gesture==='paint'&&brush.mode==='style')
    finishStroke()
    if(sync)openPanel(activePanel)
  }
}
canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  if(state)zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?20:1),-120,120)*.0018))
},{passive:false})

function clean(show){
  openPanel('')
  $('hud').hidden=!show
  $('show').hidden=show
}
for(const b of document.querySelectorAll('[data-icon]'))b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon))
for(const key of ['worlds','light','brush','code']){
  const b=action($('rail'),key==='light'?'Tune':key[0].toUpperCase()+key.slice(1),key,()=>togglePanel(key))
  b.dataset.tool=key
}
$('undo').onclick=()=>history(true)
$('redo').onclick=()=>history(false)
$('brand').onclick=()=>togglePanel('about')
$('export').onclick=()=>togglePanel('export')
$('world-title').onclick=()=>togglePanel('worlds')
$('prev').onclick=()=>openWorld((state.world+worlds.length-1)%worlds.length)
$('next').onclick=()=>openWorld((state.world+1)%worlds.length)
$('compare').onclick=()=>{finishStroke();state.original=!state.original;update()}
$('tour').onclick=()=>{openPanel('');setTour(!tour)}
$('home').onclick=()=>{
  stopTour()
  Object.assign(state,camera(worlds[state.world]))
  dirty=true
  if(activePanel==='light')openPanel('light')
}
$('show').onclick=()=>clean(true)
$('hide').onclick=()=>clean(false)
window.addEventListener('keydown',e=>{
  if(!state)return
  if(e.key==='Escape'){clean(true);stopTour();return}
  if(e.target.matches('textarea'))return
  if(e.ctrlKey||e.metaKey){
    if(e.key.toLowerCase()==='z'){e.preventDefault();history(!e.shiftKey)}
    return
  }
  if(e.target.matches('input')||e.altKey)return
  const key=e.key.toLowerCase()
  const steps={arrowleft:[-5,0],arrowright:[5,0],arrowup:[0,5],arrowdown:[0,-5]}
  if(key in steps){stopTour();turn(...steps[key])}
  else if(key==='+'||key==='=')zoom(.9)
  else if(key==='-')zoom(1/.9)
  else if(key==='0')$('home').click()
  else if(+key>=1&&+key<=styles.length)choose(+key-1)
  else if(key==='b')$('compare').click()
  else if(key==='h')clean($('hud').hidden)
  else if(key===' '&&!e.target.matches('button'))$('tour').click()
  else return
  e.preventDefault()
})

// Project data never specifies an external URL. Custom images travel as data URLs.
function asData(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
async function raster(url){
  if(typeof url!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(url))throw Error('Choose a JPEG, PNG or WebP')
  const img=await image(url)
  if(img.width!==img.height*2||img.width>8192)throw Error('Expected a 2:1 image up to 8192 pixels wide')
  return img
}
function customWorld(name,photo,depth=null){
  return {id:'custom',shaderId:4,name:name.slice(0,24)||'My panorama',view:[0,0,80],photo,depth}
}
let time=0
async function save(kind){
  finishStroke()
  const w=worlds[state.world]
  const {mask,index,codes,photo,depth}=scene
  const view={...state}
  try {
    let blob
    if(kind==='json'){
      const project={format:'atelier360-v1',world:w.id,state:view,style:styles[index].id,
        codes:Object.fromEntries(styles.map((s,i)=>[s.id,codes[i]])),
        mask:mask?await asData(new Blob([mask])):null}
      if(w.id==='custom')project.custom={name:w.name,photo:photo.src,depth:depth?.src}
      blob=new Blob([JSON.stringify(project)],{type:'application/json'})
    }
    if(kind==='html'){
      message('Embedding world…')
      view.original=false
      blob=await exportViewer({state:view,code:codes[index],mask,image:photo,depth,name:w.name})
    }
    if(kind==='frag')blob=new Blob([engine.getSource()],{type:'text/plain'})
    if(kind==='sphere'){
      const target=document.createElement('canvas')
      target.width=Math.min(4096,photo.naturalWidth)
      target.height=target.width/2
      const renderer=createEngine(target)
      try {
        renderer.setWorld(photo,depth)
        renderer.setMask(mask)
        renderer.setCode(codes[index])
        renderer.draw({...view,sphere:true},time)
        blob=await new Promise(resolve=>target.toBlob(resolve,'image/png'))
      } finally {
        renderer.dispose()
        target.getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext()
      }
    }
    if(kind==='png'){
      engine.draw(view,time)
      blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    }
    if(!blob)throw Error('Export failed')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=w.id+'-'+styles[index].id+(kind==='sphere'?'-360.png':'.'+kind)
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    message('Exported '+a.download)
  }catch(e){message(e.message)}
}

async function loadProject(file){
  const v=JSON.parse(await file.text())
  const invalid=()=>{throw Error('Invalid Atelier 360° project')}
  if(v?.format!=='atelier360-v1')invalid()
  const i=v.world==='custom'?customIndex:worlds.findIndex(w=>w.id===v.world)
  const index=styles.findIndex(s=>s.id===v.style)
  if(i<0||index<0)invalid()
  const codes=styles.map(s=>{
    const code=v.codes?.[s.id]
    if(typeof code!=='string'||code.length>200000)invalid()
    return code
  })
  const state={world:i,original:false,local:v.state?.local===true}
  const ranges={yaw:[-360,360],pitch:[-90,90],fov:[24,114],offsetX:[-1,1],offsetY:[-1,1],
    detail:[0,1],light:[-180,180],exposure:[-2,2],mix:[0,1],relief:[0,1],depth:[0,1],fog:[0,1],motion:[0,1]}
  for(const [k,[min,max]] of Object.entries(ranges)){
    const n=v.state?.[k]
    if(!Number.isFinite(n)||n<min||n>max)invalid()
    state[k]=n
  }
  let mask=null
  if(v.mask){
    const str=atob(v.mask.split(',')[1])
    if(str.length!==1024*512*4)invalid()
    mask=new Uint8Array(str.length)
    for(let j=0;j<mask.length;j++)mask[j]=str.charCodeAt(j)
  }
  const c=v.custom
  const custom=i===customIndex?customWorld(c.name,await raster(c.photo),c.depth?await raster(c.depth):null):null
  await openWorld(i,{state,index,codes,mask,drafts:{}},custom)
}
for(const id of ['upload','depth-upload','import']){
  $(id).onchange=async e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    try{
      if(file.size>(id==='import'?120:40)*1024*1024)throw Error('File too large')
      if(id==='import')return await loadProject(file)
      const img=await raster(await asData(file))
      if(id==='upload')await openWorld(customIndex,null,customWorld(file.name.replace(/\.[^.]+$/,''),img))
      else if(state.world===customIndex)await openWorld(customIndex,scene,{...worlds[customIndex],depth:img})
    }catch(e){message(e.message)}
  }
}

let last=0
function frame(now){
  const dt=Math.min(.06,(now-last)/1000)
  last=now
  time+=dt
  if(state){
    if(tour)turn(dt*5,0)
    if(dirty||(!state.original&&(state.motion||scene.codes[scene.index].includes('uTime')))){
      engine.draw(state,time)
      const angle=String(wrap(Math.round(state.yaw))).padStart(3,'0')+'°'
      if($('bearing').textContent!==angle)$('bearing').textContent=angle
      dirty=false
    }
  }
  requestAnimationFrame(frame)
}
window.addEventListener('resize',()=>dirty=true)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();message('Graphics interrupted. Waiting for recovery…')})
canvas.addEventListener('webglcontextrestored',()=>{
  engine=createEngine(canvas)
  if(scene){engine.setWorld(scene.photo,scene.depth);engine.setCode(scene.codes[scene.index]);engine.setMask(scene.mask)}
  dirty=true
})
$('hud').inert=true
try{
  engine=createEngine(canvas)
  const params=new URLSearchParams(location.search)
  const i=Math.max(0,worlds.findIndex(w=>w.id===params.get('world')))
  const first=fresh(i)
  first.index=Math.max(0,styles.findIndex(s=>s.id===params.get('style')))
  openWorld(i,first)
  requestAnimationFrame(frame)
}catch(e){$('loading').textContent=e.message}

// Node 24 + installed Chrome. Optional first argument: older checkout for A/B.
// Run from the repository root, e.g. node tools/benchmark.mjs ../baseline
import {chromium} from 'playwright'
import {resolve} from 'node:path'

const base=process.argv[2], timer=process.env.TIMER==='1'
const browser=await chromium.launch({
  channel:'chrome', args:['--enable-gpu','--enable-webgl-draft-extensions',
    ...(process.platform==='darwin'?['--use-angle=metal']:[])]
})
try {
  const page=await browser.newPage()
  await page.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/')return route.fulfill({
      body:'<canvas width="1920" height="1080"></canvas>',contentType:'text/html'
    })
    if(!/^\/(base|new)\/proc\/(scenes\/)?[\w-]+\.js$/.test(path))return route.abort()
    const [,version,...files]=path.split('/')
    return route.fulfill({path:resolve(version==='base'?base:'.',...files)})
  })
  await page.goto('http://localhost/')
  console.log(browser.version())
  const edit=process.env.EDIT==='1'
  for(const id of process.env.WORLD?process.env.WORLD.split(','):['tide','ember','reef','dune',...(base?[]:['jelly','cloud','geode','paper'])]){
    const results={}
    for(const version of base?['base','new','new','base']:['new']){
      const {gpu,times}=await page.evaluate(async({id,version,edit,timer})=>{
        const {createRenderer}=await import('/'+version+'/proc/renderer.js')
        const {worlds,defaults}=await import('/'+version+'/proc/worlds.js')
        const w=worlds.find(w=>w.id===id), s=defaults(w)
        const canvas=document.querySelector('canvas')
        const r=createRenderer(canvas), gl=canvas.getContext('webgl2')
        const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
        const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
        if((timer&&!ext)||/swiftshader|llvmpipe/i.test(gpu))throw Error('Hardware GPU and timer queries required')
        const times=[], pixel=new Uint8Array(4)
        if(id==='jelly')s.touches=[[-3,1.5,-10,3],[5,3,0,4],[-6,5,5,5],[1,9,9,6]]
        if(id==='geode')s.touches=[[1,0,-5,4]]
        r.load(w)
        // Use six-frame queries so each sample includes two shadow update
        // intervals. Keep both versions on the same animated camera path.
        for(let i=-36;i<180;i+=6){
          const q=timer?gl.createQuery():null, start=performance.now()
          if(timer)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
          for(let j=0;j<6;j++){
            const t=(i+j)/60
            s.camera[0]=w.camera[0]+Math.sin(t*2)*2
            s.camera[3]=w.camera[3]-Math.sin(t*2)*8
            if(edit)s.params[0]=id==='paper'?45+44*Math.sin(2*t):w.params[0][3]*(1+.1*Math.sin(2*t))
            r.draw(s,4+t)
          }
          if(!timer){
            // A synchronous pixel read waits for all six draws to complete.
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
            if(i>=0)times.push((performance.now()-start)/6)
            continue
          }
          gl.endQuery(ext.TIME_ELAPSED_EXT)
          gl.flush()
          const deadline=performance.now()+10000
          while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
            if(performance.now()>deadline)throw Error('GPU query timed out')
            await new Promise(resolve=>setTimeout(resolve,4))
          }
          if(gl.getParameter(ext.GPU_DISJOINT_EXT))throw Error('Disjoint timer')
          if(i>=0)times.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/6e6)
          gl.deleteQuery(q)
        }
        if(gl.getError())throw Error('WebGL error')
        r.dispose()
        return {gpu,times}
      },{id,version,edit,timer})
      if((id==='tide'||id===process.env.WORLD?.split(',')[0])&&!Object.keys(results).length)console.log(gpu,timer?'query':'synchronized',edit?'editing':'flight')
      ;(results[version]??=[]).push(...times)
    }
    for(const [key,list] of Object.entries(results)){
      list.sort((a,b)=>a-b)
      const mean=list.reduce((a,b)=>a+b,0)/list.length
      console.log(id,key,'mean ms/frame',mean.toFixed(2),'p95 batch mean',list[Math.ceil(list.length*.95)-1].toFixed(2))
    }
  }
}finally{await browser.close()}

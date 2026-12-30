import lagoon from './scenes/lagoon.js'
import undertow from './scenes/undertow.js'
import sorbet from './scenes/sorbet.js'
import breakwater from './scenes/breakwater.js'
import citrine from './scenes/citrine.js'
import vesper from './scenes/vesper.js'
import tide from './scenes/tide.js'
import ember from './scenes/ember.js'
import reef from './scenes/reef.js'
import dune from './scenes/dune.js'
import jelly from './scenes/jelly.js'
import cloud from './scenes/cloud.js'
import geode from './scenes/geode.js'
import paper from './scenes/paper.js'
import {finish} from './finish.js'

// Group related parametric meshes into editable structures. ID zero is the
// environment. The thousands digit identifies a named class of parts.
const parts={
  tide:[['Armillary','Rotunda','Lily bed','Flock'],`
    if(g<=4)return 1000;
    if(g<=8)return 2000+(g<7?i/8:g==7?i:i%8);
    if(g==11||g==12)return 3000+(g==11?i/25:i/60);
    if(g==14)return 3000+((i/30)*8)/25;
    if(g==13)return 4000+i/10;`],
  ember:[['Bathhouse','Bridge','Lantern string','Boat','Sky lanterns'],`
    if(g==0)return 1000+(i/5==49?24:i/5);
    if(g==1||g==11)return 1000+(g==1?i:i/4);
    if(g==9||g==10)return 1024;
    if(g==2||g==3)return 2000+(g==2?i/5:i/34);
    if(g==4||g==12)return 3000+(g==4?i:i/2);
    if(g==5)return i<736?3000+i/16:i<756?1024:5000;
    if(g==6)return 4000+i;`],
  reef:[['Nautilus','Vault','Coral tree','Pebbles','Shoal','Cup corals'],`
    if(g==1||g==2)return 1000+i+(g==2?3:0);
    if(g==3)return 2000+i;
    if(g==4)return 3000+i/31;
    if(g==5)return 4000+i/7;
    if(g==6)return 5000+i/26;
    if(g==7)return 6000+i/5;`],
  dune:[['Ring','Spire','Palm','Outcrop','Grass tuft'],`
    if(g==2||g==3)return 1000+i;
    if(g==4||g==5)return 2000+(g==5?0:i);
    if(g==6)return 4000+i;
    if(g==9&&i>=12672)return 5000+(i-12672)/32;
    if(g>=7)return 3000+(g==7?i:g==8?i/12:i/528);`]
}
// All other grid positions depend only on parameters and seed.
const moving={tide:[0,2,13],ember:[5,6,10],reef:[6,8],dune:[3,8,9]}
const original=[tide,ember,reef,dune].map(w=>({
  ...w,labels:parts[w.id][0],staticGroups:w.groups.map(g=>g[0]).filter(id=>!moving[w.id].includes(id)),
  finish,parts:'int part(int g,int i){'+parts[w.id][1]+'\nreturn 0;\n}'
}))
export const worlds=[lagoon,breakwater,undertow,sorbet,citrine,vesper,...original,...[jelly,cloud,geode,paper].map(w=>({...w,finish}))]
export function partName(world,id){
  return world.labels[Math.floor(id/1000)-1]+' '+(id%1000+1)
}
export function defaults(world){
  return {camera:world.camera.slice(),params:world.params.map(x=>x[3]),
    seed:0,sun:0,fog:world.fog??1,style:0,mix:1,bloom:world.bloom??.35,exposure:0,speed:1,edits:{},selected:0}
}

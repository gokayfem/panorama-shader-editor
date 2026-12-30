export const worlds = [
  {id:'tide', name:'The Orrery', view:[10,15,94]},
  {id:'ember', name:'Lantern Quay', view:[-41,10,94]},
  {id:'reef', name:'Porcelain Sea', view:[20,0,82]},
  {id:'dune', name:'Ochre Vale', view:[-7,4,76]},
  {id:'citrine', name:'Citrine Mile', view:[-19,12,67], shaderId:5},
  {id:'vesper', name:'Apricot Heights', view:[15,6,82], shaderId:6},
  {id:'undertow', name:'Salt Basilica', view:[118,16,78], shaderId:7},
  {id:'breakwater', name:'Breakwater', view:[3,4,66], shaderId:8},
  {id:'sorbet', name:'Sorbet Canyon', view:[2,10,73], shaderId:9}
]

// The optional upload follows the built-ins. Keep GLSL world 4 for older projects.
export const customIndex = worlds.length

export function camera(world) {
  const [yaw,pitch,fov] = world.view
  return {yaw,pitch,fov,offsetX:0,offsetY:0}
}

export function defaults(i) {
  return {world:i,shaderId:worlds[i].shaderId??i,...camera(worlds[i]), original:false,local:false,
    detail:0.5,light:-42,relief:0.06,depth:0.65,fog:0,exposure:0,mix:1,motion:0.6,
    ...(worlds[i].shaderId>=5 ? {motion:0, relief:0} : {})}
}

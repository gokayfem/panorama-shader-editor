export const worlds = [
  {id:'tide', name:'The Orrery', view:[10,15,94]},
  {id:'ember', name:'Lantern Quay', view:[-41,10,94]},
  {id:'reef', name:'Porcelain Sea', view:[20,0,82]},
  {id:'dune', name:'Ochre Vale', view:[-7,4,76]}
]

export function camera(world) {
  const [yaw,pitch,fov] = world.view
  return {yaw,pitch,fov,offsetX:0,offsetY:0}
}

export function defaults(i) {
  return {world:i,...camera(worlds[i]), original:false,local:false,
    detail:0.5,light:-42,relief:0.06,depth:0.65,fog:0,exposure:0,mix:1,motion:0.6}
}

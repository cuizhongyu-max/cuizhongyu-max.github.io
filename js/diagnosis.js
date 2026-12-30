import data from './diagnosis-data.js'
export const edges=data.centres.slice(1).map((x,i)=>(x+data.centres[i])/2)
export function predict(x,k){
  let node=data.trees[k]
  while(node.length===4)node=node[Math.fround(x[node[0]])<=node[1]?2:3]
  return node
}
export const speeds=[[16,24,20],[24,16,20]]
export function stats(v){
  const mean=v.reduce((a,b)=>a+b)/v.length
  return [mean,Math.min(...v),Math.max(...v),Math.sqrt(v.reduce((a,b)=>a+(b-mean)**2,0)/v.length),mean*v.length*4,v[1],(v[0]+v[2])/2]
}
export function motion(scene,b,t){
  const step=start=>{const u=Math.min(1,Math.max(0,(t-start)/3));return u*u*u*(10+u*(-15+6*u))}
  const passing=!scene&&b
  const offset=passing?5.6*t-12.8/Math.PI*Math.sin(Math.PI*t/8):8*(1-Math.exp(-t/2))
  const speed=16+(passing?5.6-1.6*Math.cos(Math.PI*t/8):4*Math.exp(-t/2))
  const lane=scene?b*step(6):1-b*(step(2)-step(12))
  const action=!b?'Lane keeping':scene?(t>=6&&t<9?'Mandatory lane change':'Lane keeping'):
    t>=2&&t<5?'Discretionary lane change':t>=12&&t<15?'Return to target lane':'Lane keeping'
  return {offset,speed,lane,action,x:16*t+offset}
}

// Longitudinal net spacing to a fully leading target-lane vehicle.
// A vehicle with an overlapping longitudinal footprint is alongside.
export const trafficOffsets=[-25,40,120]
export function reference(offset){
  const length=4.5
  const ahead=trafficOffsets.find(x=>x-offset>=length)
  return {ahead,adjacent:trafficOffsets.some(x=>Math.abs(x-offset)<length),
    gap:ahead==null?null:ahead-offset-length}
}

export const sum = a => a.reduce((x,y)=>x+y,0)
export const best = a => a.indexOf(Math.max(...a))
export const clamp = x => Math.max(0, Math.min(1,x))
export function smooth(x){
  const t=clamp(x)
  return t**3*(10-15*t+6*t*t)
}
export function normalise(a){
  const total=sum(a)
  return a.map(x=>total ? x/total : 0)
}
export function softmax(scores){
  const top=Math.max(...scores)
  return normalise(scores.map(x=>Number.isFinite(x)? Math.exp(x-top):0))
}
export function combine(prior,conditional){
  const supported=normalise(prior.map((p,i)=>sum(conditional[i])?p:0))
  const joint=conditional.map((row,i)=>row.map(p=>p*supported[i]))
  const marginal=[0,1].map(k=>sum(joint.map(row=>row[k])))
  const pair=sum(supported)?best(joint.flat()):-1
  return {supported,joint,marginal,pair}
}
export function decode(pair,branches){
  if(pair<0)return null
  const paths=branches[Math.floor(pair/2)][pair%2].paths
  return paths.filter(p=>p.valid).reduce((a,b)=>a.likelihood>=b.likelihood?a:b)
}

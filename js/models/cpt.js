import {sum} from '../models.js'
export const defaults={alpha:.8,beta:.9,loss:1.6,gamma:.8,delta:.75}
export const weight=(p,k)=>p<=0?0:p>=1?1:p**k/(p**k+(1-p)**k)**(1/k)
export const value=(z,q)=>z>=0?z**q.alpha:-q.loss*(-z)**q.beta
export const blend=(a,b,w)=>(1-w)*a+w*b

export function evaluate(points,ref,scale,q=defaults,mode=2){
  const merged=new Map()
  for(const [x,p] of points) merged.set(x,(merged.get(x)||0)+p)
  const ordered=[...merged].sort(([a],[b])=>a-b)
  const rows=ordered.map(([x,p],i)=>{
    const relative=x-ref, z=relative/scale
    const tail=z<0?ordered.slice(0,i):ordered.slice(i+1)
    const before=sum(tail.map(d=>d[1]))
    const cumulative=Math.min(1,before+p)
    const k=z<0?q.delta:q.gamma
    const pi=mode===2?weight(cumulative,k)-weight(before,k):p
    const v=mode===0?z:value(z,q)
    return {x,relative,z,p,before,cumulative,pi,v,term:pi*v}
  })
  return {rows,score:sum(rows.map(r=>r.term))}
}
export function compare(gain,risk,w,q,mode,margin=.62){
  // Each row is a paired time advantage, safety margin and probability.
  const choices=[
    [[-2,.48,.15],[0,.65,.55],[1,.8,.3]],
    [[-5,.12,risk],[0,.5,.15],[gain,margin,.85-risk]]
  ]
  return choices.map(points=>{
    const eff=evaluate(points.map(([x,,p])=>[x,p]),0,5,q,mode)
    const safe=evaluate(points.map(([,y,p])=>[y,p]),.5,.5,q,mode)
    return {points,eff,safe,total:blend(eff.score,safe.score,w)}
  })
}


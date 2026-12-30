import {sum,clamp,smooth,normalise,softmax,combine,decode} from '../models.js'
import {evaluate,blend} from './cpt.js'

export const centres=[-40,-20,-3,20,40]
const drift=[-.25,-.25,.35,-.25,-.25]
export const dt=1
export const length=4.5, width=1.8
export const traffic=(x,t,u)=>x+(16+u+drift[centres.indexOf(x)])*t
export function gapAt(i,t,u){
  const left=traffic(centres[i],t,u)+length/2
  const right=traffic(centres[i+1],t,u)-length/2
  return {left,right,x:(left+right)/2,space:right-left}
}
export function opportunity(i,t,D,u){
  const {space,x}=gapAt(i,t,u)
  const d=x-16*t
  const reachable=t>=3 && Math.abs(d)<=1.1*t*t
  const room=D-(16*t+d+length/2)
  const accept=clamp((space-length-4)/10)
  const finish=clamp(room/25)
  const amount=reachable?accept*finish:0
  return {d,space,reachable,accept,finish,room,amount}
}
// Synthetic longitudinal displacement follows a cosine easing.
export function position(path,t){
  const {delta,start,duration,change}=path
  return [16*t+delta*(1-Math.cos(Math.PI*t/5))/2,
    change?3.6*smooth((t-start)/duration):0]
}
function candidate(i,change,k,D,u){
  const offset=gapAt(i,5,u).x-80
  const path={change,start:[1.45,1.85,2.15][k],duration:[3.4,3,2.8][k],
    delta:change?offset+(k-1)*3:offset*.32+(k-1)*5}
  const [x]=position(path,5)
  let clearance=Infinity, aligned=true
  for(let j=0;j<=250;j++){
    const t=j/50,[s,y]=position(path,t)
    if(y>=width-.1){
      const gap=gapAt(i,t,u)
      if(s-length/2<gap.left+1 || s+length/2>gap.right-1)aligned=false
      for(const c of centres)clearance=Math.min(clearance,Math.abs(s-traffic(c,t,u))-length)
    }
  }
  const acceleration=Math.abs(path.delta)*Math.PI**2/50
  const reason=acceleration>4.6?'Acceleration':x+length/2+(change?0:40)>D?'Boundary':
    clearance<1?'Clearance':change&&!aligned?'Alignment':''
  const margin=(change?Math.min(1,clearance/6):.7)*(1-acceleration/12)
  return {...path,reason,valid:!reason,eff:x-80,safe:margin,proposal:[.25,.5,.25][k]}
}
export function branch(i,a,D,u,recent=0){
  const paths=[0,1,2].map(k=>candidate(i,a,k,D,u))
  const valid=sum(paths.map(p=>p.valid?p.proposal:0))
  for(const p of paths)p.initial=p.delta*Math.PI**2/50
  const likelihood=softmax(paths.map(p=>p.valid?-.5*((p.initial-recent)/1.5)**2:-Infinity))
  paths.forEach((p,k)=>Object.assign(p,{likelihood:likelihood[k],mass:valid*likelihood[k]}))
  return {paths,valid,failed:1-valid}
}
export function evaluateBranches(pair){
  for(const [i,b] of pair.entries()){
    const other=pair[1-i]
    const criterion=(key,fallback,failure,scale)=>{
      const ref=other.valid?sum(other.paths.map(p=>p[key]*p.likelihood)):fallback
      const points=b.paths.filter(p=>p.valid).map(p=>[p[key],p.mass])
      points.push([failure,b.failed])
      return {ref,score:evaluate(points,ref,scale).score}
    }
    b.eff=criterion('eff',0,-35,20)
    b.safe=criterion('safe',.5,0,1)
    b.score=blend(b.eff.score,b.safe.score,.28)
  }
  return softmax(pair.map(b=>b.valid?2*b.score:-Infinity))
}
export function forecast(D,u,recent=0){
  const cells=centres.slice(1).map((_,i)=>Array.from({length:8},(_,j)=>opportunity(i,(j+1)*dt,D,u)))
  const totals=cells.map(row=>sum(row.map(c=>c.amount*dt)))
  const scores=totals.map(x=>x>0?.85*x:-Infinity)
  const prior=softmax(scores)
  const branches=centres.slice(1).map((_,i)=>[0,1].map(a=>branch(i,a,D,u,recent)))
  const conditional=branches.map(evaluateBranches)
  const result=combine(prior,conditional)
  return {cells,totals,scores,prior,branches,conditional,...result,selected:decode(result.pair,branches)}
}





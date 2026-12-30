import {starts,gap,L,boundary,horizon,v0,duration} from './insertion-demo.js'
import {softmax} from '../models.js'

export const ids=starts.slice(1).map((_,i)=>i)
const sigmoid=x=>1/(1+Math.exp(-x))
const referenceTime=1,epsilon=1e-9,kappa=1.15
function limit(t,a,cap){
 const ramp=Math.min(t,(cap-v0)/a)
 return v0*ramp+a*ramp*ramp/2+cap*(t-ramp)
}

// t denotes potential completion. Nominal progress already includes the lane change.
export function inspect(i,t){
 const {left,right,space}=gap(i,t)
 const lower=Math.max(left+L/2+1.5,limit(t,-2.5,11.5))
 const upper=Math.min(right-L/2-1.5,limit(t,3.6,21),boundary-L/2)
 const available=t>=duration&&lower<=upper
 const acc=sigmoid((space-11)/3.5)
 const comp=sigmoid((boundary-L/2-v0*t)/18)
 return {t,space,acc,comp,value:available?acc*comp:null}
}

export function probabilities(areas){
 const scores=areas.map(a=>a>0?kappa*Math.log(epsilon+a):-Infinity)
 return areas.some(a=>a>0)?softmax(scores):areas.map(()=>0)
}

export function infer(step=.001){
 const rows=ids.map(i=>{
  const windows=[]
  let area=0,peak=0
  for(let n=0;n*step<horizon;n++){
   const start=n*step,end=Math.min(horizon,(n+1)*step)
   const {value}=inspect(i,(start+end)/2)
   if(value===null)continue
   if(windows.at(-1)?.end===start)windows.at(-1).end=end
   else windows.push({start,end})
   area+=value*(end-start)/referenceTime
   peak=Math.max(peak,value)
  }
  return {windows,area,peak}
 })
 const prior=probabilities(rows.map(row=>row.area))
 return rows.map((row,i)=>({...row,prob:prior[i]}))
}

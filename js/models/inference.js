import {compare,defaults} from './cpt.js'
import {softmax,sum} from '../models.js'
export const trials=[[8,.09,.65],[4,.2,.51],[11,.06,.72],[6,.15,.58],[3,.19,.46],[9,.12,.56]]
export const unseen=[7,.13,.59]
const grid=Array.from({length:101},(_,i)=>i/100)
function logit([gain,risk,margin],theta){
  const [stay,pass]=compare(gain,risk,theta,defaults,2,margin)
  return 6*(pass.total-stay.total)
}
export function infer(answers){
  const n=answers.filter(a=>a!=null).length
  const logs=grid.map(t=>answers.reduce((s,a,i)=>{
    if(a==null)return s
    const z=(a?1:-1)*logit(trials[i],t)
    return s+Math.min(z,0)-Math.log1p(Math.exp(-Math.abs(z)))
  },0))
  const post=softmax(logs)
  const pred=grid.map(t=>1/(1+Math.exp(-logit(unseen,t))))
  const mean=sum(grid.map((t,i)=>t*post[i]))
  const sd=Math.sqrt(sum(grid.map((t,i)=>post[i]*(t-mean)**2)))
  const weak=n<3||sd>.23||Math.max(...logs)<-n*.65
  return {post,weak,n,mean,sd,before:sum(pred)/101,after:sum(pred.map((p,i)=>p*post[i]))}
}

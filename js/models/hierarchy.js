import {starts,speeds,centre,L,W,lane,v0,boundary} from './insertion-demo.js'
import {sum,softmax,combine,decode} from '../models.js'
import {evaluate,blend} from './cpt.js'

export function pose(p,t){
 const u=t/p.T,s=Math.max(0,Math.min(1,(t-p.start)/p.duration))
 return {x:v0*t+u**3*(p.A+u*(p.B+p.C*u)),v:v0+u*u*(3*p.A+u*(4*p.B+5*p.C*u))/p.T,
 a:u*(6*p.A+u*(12*p.B+20*p.C*u))/p.T**2,
 y:lane*s**3*(10+s*(-15+6*s)),ay:lane*60*s*(1-s)*(1-2*s)/p.duration**2}
}
// Bracket events in simulation time, independently of playback frames.
function first(lo,hi,test){
 for(let n=0;n<32;n++){
  const t=(lo+hi)/2
  if(test(t))hi=t
  else lo=t
 }
 return hi
}
function candidate(g,k,start,duration,offset,mu,shift){
 const T=start+duration,v=(speeds[g]+speeds[g+1])/2
 const d=(starts[g]+starts[g+1])/2+shift+offset+(v-v0)*T,h=(v-v0)*T
 const p={g,id:(start<5?'C':'P')+(k+1),start,duration,T,mu,A:10*d-4*h,B:7*h-15*d,C:6*d-3*h,peak:0,stop:T,valid:true}
 let ax=0,ay=0,front=0,rear=0,safe=0
 const violation=t=>{
  const {x,y,v,a,ay}=pose(p,t)
  if(x+L/2>boundary)return 'Completion boundary'
  if(Math.abs(a)>3.6||v<0||v>21)return 'Longitudinal limit'
  if(Math.abs(ay)>2.4)return 'Lateral limit'
  if(y+W/2>=lane/2){
   if(x-centre(g,t)-shift-L<1.5)return 'Rear clearance'
   if(centre(g+1,t)+shift-x-L<1.5)return 'Front clearance'
  }
 }
 const contact=t=>{
  const {x,y}=pose(p,t)
  return Math.abs(y-lane)<=W?starts.findIndex((_,i)=>Math.abs(x-centre(i,t)-shift)<=L):-1
 }
 p.firstViolationTime=p.firstContactTime=p.contactVehicle=null
 for(let j=0;j<=Math.ceil(T*100);j++){
  const t=Math.min(j/100,T),lo=Math.max(0,t-.01)
  if(!p.valid||violation(t)){
   if(p.valid){
    p.valid=false
    p.stop=p.firstViolationTime=first(lo,t,violation)
    p.reason=violation(p.stop)
    if(!p.reason.endsWith('clearance'))break
   }
   // Only illustrate the consequence. Rejected motion never enters the feature set.
   if(contact(t)>=0){
    p.stop=p.firstContactTime=first(lo,t,u=>contact(u)>=0)
    p.contactVehicle=contact(p.stop)
    break
   }
   continue
  }
  const {x,v,a,ay:b}=pose(p,t)
  const f=centre(g+1,t)+shift-x-L,r=x-centre(g,t)-shift-L
  if(Math.abs(a)>Math.abs(p.peak))p.peak=a
  if(j<500){
   ax+=a*a;ay+=b*b
   front+=1/(1+Math.abs(f));rear+=1/(1+Math.abs(r))
   // Project closing conflicts with the intended pair as the vehicle approaches alignment.
   const risk=(dist,closing)=>dist>=0&&closing>0&&dist<closing*3.5
   if(!risk(f,v-speeds[g+1])&&!risk(r,speeds[g]-v))safe++
  }
 }
 if(!p.valid){
  for(let i=0;i<=Math.ceil(p.stop*100);i++){
   const {a}=pose(p,Math.min(i/100,p.stop))
   if(Math.abs(a)>Math.abs(p.peak))p.peak=a
  }
  return p
 }
 p.eff=pose(p,5).x/5;p.safe=safe/500
 p.features=[p.eff,-ax/500,-ay/500,-front/500,-rear/500]
 return p
}
export function generate(g,shift=0){
 const mid=(starts[g]+starts[g+1])/2+shift

 const t=Math.round(100*Math.min(6.6,5.3+mid/20))/100
 return [[5,5.1,5.25],[t-3.2,t-3,t-3.1]].map((times,m)=>{
  // A delayed onset cannot finish before 8 s. Exclude impossible support before sampling.
  if(!m&&centre(g,8)+shift+L+1.5>boundary-L/2)return []
  const offsets=m?[g===1?-2.8:-1.5,0,1.8]:[-2,0,2]
  const edges=[-3,(offsets[0]+offsets[1])/2,(offsets[1]+offsets[2])/2,3]
  const paths=times.map((start,k)=>{
   const span=m?[3.2,3,3.1][k]:[3,3,3.1][k]
   const mu=(edges[k+1]-edges[k])/6
   return candidate(g,k,m&&g===1&&k===0?1.6:start,span,offsets[k]-(m?Math.max(0,mid-22)*.12:0),mu,shift)
  })
  return paths
 })
}
export function assess(paths,profile){
 const valid=sum(paths.map(p=>p.valid?p.mu:0))
 const scored=paths.map(p=>p.valid?sum(p.features.map((x,k)=>(x-profile.mean[k])/profile.scale[k]*profile.w[k])):null)
 const probs=softmax(paths.map((p,i)=>p.valid?Math.log(p.mu)+scored[i]:-Infinity))
 const list=paths.map((p,i)=>({...p,reward:scored[i],likelihood:p.valid?probs[i]:null,mass:p.valid?valid*probs[i]:0}))
 return {paths:list,valid,failed:paths.length?1-valid:0,mode:list.filter(p=>p.valid).sort((a,b)=>b.likelihood-a.likelihood)[0]}
}
export function predict(prior,profile,shift=0){
 const branches=prior.map((p,g)=>(p?generate(g,shift):[[],[]]).map(paths=>assess(paths,profile)))
 const conditional=branches.map(pair=>{
  if(!pair.every(b=>b.valid))return pair.map(b=>Number(!!b.valid))
  return softmax(pair.map((b,i)=>{
   b.ref=pair[1-i].mode
   const score=(key,scale)=>evaluate([...b.paths.filter(p=>p.valid).map(p=>[p[key],p.mass]),[0,b.failed]],b.ref[key],scale).score
   b.eff=score('eff',10)
   b.safe=score('safe',1)
   b.total=blend(b.eff,b.safe,profile.theta)
   return 2*b.total
  }))
 })
 const result=combine(prior,conditional)
 return {...result,branches,conditional,selected:decode(result.pair,branches)}
}

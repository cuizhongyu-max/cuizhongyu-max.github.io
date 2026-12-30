// Independent insertion experiment. Distances in metres, times in seconds.
export const starts=[-9,8,23.5,46,76], speeds=[12.1,12,12.5,12.6,13]
export const L=4.5,W=1.8,lane=3.6,boundary=120,v0=16,duration=3
export const horizon=(boundary-L/2)/v0
export const centre=(i,t)=>starts[i]+speeds[i]*t
export function gap(i,t){
 const left=centre(i,t)+L/2,right=centre(i+1,t)-L/2
 return {left,right,space:right-left,mid:(left+right)/2}
}

// Quintic Hermite interpolation with zero acceleration at both ends.
export function state(plan,t){
 if(!plan)return {x:v0*t,y:0,v:v0,a:0,ay:0}
 const {T,A,B,C,end,v}=plan
 if(t>=T)return {x:end+v*(t-T),v,a:0,y:lane,ay:0}
 const u=t/T,s=Math.max(0,(t-T+duration)/duration)
 return {
  x:v0*t+u**3*(A+u*(B+C*u)),
  v:v0+u*u*(3*A+u*(4*B+5*C*u))/T,
  a:u*(6*A+u*(12*B+20*C*u))/(T*T),
  y:lane*s**3*(10+s*(-15+6*s)),
  ay:lane*60*s*(1-s)*(1-2*s)/duration**2
 }
}
function feasible(p){
 if(p.end+L/2>boundary)return false
 // Include first lane entry, execution and the short following period.
 const n=Math.ceil(p.T/.02)
 for(let j=0;j<=n;j++){
  const t=p.T*j/n,{x,y,v,a,ay}=state(p,t)
  if(v<0||v>21||Math.abs(a)>3.6||Math.abs(ay)>2.4)return false
  if(y+W/2>=lane/2-.05){
   const {left,right}=gap(p.i,t)
   if(x-L/2-left<1.6||right-x-L/2<1.6)return false
  }
 }
 const {left,right}=gap(p.i,horizon),{x}=state(p,horizon)
 return x-L/2-left>=1.5&&right-x-L/2>=1.5
}
function search(i,T){
 const {mid,space}=gap(i,T),v=(speeds[i]+speeds[i+1])/2
 const span=(space-L)/2-1.6
 if(span<0)return null
 for(const fraction of [0,-.25,.25,-.5,.5,-.75,.75,-1,1]){
  const end=mid+span*fraction,d=end-v0*T,h=(v-v0)*T
  const p={i,T,end,v,A:10*d-4*h,B:7*h-15*d,C:6*d-3*h}
  if(feasible(p))return p
 }
 return null
}
export function insertionPlans(i){
 const samples=Array.from({length:Math.floor(horizon*20)+1},(_,j)=>{
  const t=j/20,plan=t>=duration?search(i,t):null
  return {t,plan}
 })
 const valid=samples.filter(s=>s.plan)
 return {samples,plan:valid[Math.floor(valid.length/6)]?.plan??null}
}

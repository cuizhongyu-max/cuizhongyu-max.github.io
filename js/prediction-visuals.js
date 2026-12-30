import {position,traffic,centres,gapAt,length,width} from './models/traffic.js'
import {svg,car,path,label,dot,teal,blue,grey} from './visualisation.js'

const dash='stroke-dasharray="5 5"'
const line=(fn,n=100)=>Array.from({length:n+1},(_,j)=>(j?'L':'M')+fn(j/n).join(' ')).join(' ')

// Fixed longitudinal frame. Lateral distances use a separate scale for legibility.
export function road({D=120,u=0,t=0,g=-1,paths=[],selected,reference=false,compare=false}={}){
 const W=matchMedia('(max-width:600px)').matches?480:900
 const sx=W/((compare?194:D+54)+(reference?51:0)), X=x=>(x+46)*sx, Y=y=>47+14*y
 const B=X(D),end=reference?Math.min(16*t,D-length/2):0
 const [x,y]=selected?position(selected,t):[end,0]
 const vehicle=(s,h,c)=>car(X(s),Y(h),c,length*sx/40,width*sx*1.22/20)
 let a=`<rect y="22" width="100%" height="50" fill="#eff3f7"/><rect y="72" width="100%" height="50" fill="#e1f3f0"/>`
 a+=path(`M0 72H${W}`,grey,1,dash)+path(`M${B} 19V124`,'#405977',2,dash)
 a+=label(B-82,14,'Completion boundary')+label(70,14,'Travel direction →')
 for(let i=0;i<4;i++){
  const gap=gapAt(i,t,u)
  if(i===g)a+=`<rect x="${X(gap.left)}" y="78" width="${sx*gap.space}" height="39" fill="#a3ded7"/>`
  a+=path(`M${X(gap.left)} 122v4H${X(gap.right)}v-4`,i===g?teal:grey,i===g?3:1)+label(X(gap.x),145,'G'+i)
 }
 for(const p of [...paths].sort((a,b)=>Number(a===selected)-Number(b===selected))){
  if(!p.valid)continue
  const d=line(f=>{const [s,h]=position(p,5*f);return [X(s),Y(h)]})
  const c=compare?(p.change?teal:blue):p===selected?teal:grey
  a+=path(d,c,p===selected?4:2,compare||p===selected?'':dash)
  if(compare){const [s,h]=position(p,5);a+=dot(X(s),Y(h),c,3)}
 }
 for(const c of centres)a+=vehicle(traffic(c,t,u),3.6,grey)
 a+=vehicle(x,y,teal)
 return svg(a,`${t.toFixed(2)} s. Target lane below, gaps G0 to G3 from left to right. Boundary at ${D} m. ${g>=0?'G'+g+' highlighted.':''}`,W,152)
}

export function speed(f,r,t){
 const W=matchMedia('(max-width:600px)').matches?440:740
 const X=s=>42+(s+3)*(W-65)/8,Y=v=>122-(v-16)*19
 let a=label(92,15,'Speed (m/s)')+label(W-68,15,'Time (s)')
 for(const v of [12,14,16,18,20])a+=label(19,Y(v)+5,v)+path(`M42 ${Y(v)}H${X(5)}`,'#d6e1e4',1)
 for(let s=-3;s<=5;s++)a+=label(X(s),236,s===0?'Now':s)
 a+=path(`M${X(0)} 22V216`,grey,1,dash)+path(line(h=>[X(3*h-3),Y(16+r*(3*h-3))]),'#102943')
 const V=(p,s)=>16+p.delta*Math.PI/10*Math.sin(Math.PI*s/5)
 const ps=f.branches.flat()[f.pair].paths
 ps.forEach((p,i)=>{
  const active=p===f.selected
  a+=path(line(h=>[X(5*h),Y(V(p,5*h))]),active?teal:grey,active?4:2,active?'':dash)
  a+=label(X(2.5),Y(V(p,2.5))-7,'ABC'[i])
 })
 return svg(a+dot(X(t),Y(V(f.selected,t)),teal),`Three seconds of speed history ending at 16 m/s and five seconds of forecast speed. Path ${'ABC'[ps.indexOf(f.selected)]} selected.`,W,245)
}

export function player(root,duration,name,render){
 root.innerHTML=`<div class="frames"></div><div class="run"><button>Play</button><button>Replay</button><input aria-label="${name} time in seconds" type="range" min="0" max="${duration}" step="0.05" value="0"><span></span></div>`
 const [play,replay]=root.querySelectorAll('button'),input=root.querySelector('input')
 let frame,origin
 function draw(t){
  input.value=t
  root.querySelector('span').textContent=t.toFixed(2)+' s'
  root.firstChild.innerHTML=render(t)
 }
 function pause(){cancelAnimationFrame(frame);frame=null;play.textContent='Play'}
 function tick(now){
  if(!root.isConnected)return pause()
  const t=Math.min(duration,Math.max(0,(now-origin)/1000))
  draw(t)
  if(t===duration)pause()
  else frame=requestAnimationFrame(tick)
 }
 function start(t){pause();origin=performance.now()-1000*t;play.textContent='Pause';frame=requestAnimationFrame(tick)}
 play.onclick=()=>frame?pause():start(+input.value%duration)
 replay.onclick=()=>start(0)
 input.oninput=()=>{pause();draw(+input.value)}
 draw(0)
 return t=>{pause();draw(t)}
}

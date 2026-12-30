import {starts,centre,gap,L,W,lane,boundary,horizon,duration,state,insertionPlans} from './models/insertion-demo.js'
import {svg,car,path,teal,grey} from './visualisation.js'

import {ids,infer,inspect} from './models/gap-opportunity.js'
import {scores,targetMath} from './gap-maths.js'
export const rows=infer()
const times=Array.from({length:Math.floor(horizon*2)+1},(_,i)=>i/2)
const colours=['#e1f3ed','#b9e4d7','#77c9b5','#299e89','#006d62']
function shade(value){
 if(value===null)return '#eef1f1'
 const x=value*4,j=Math.min(3,Math.floor(x))
 const rgb=[1,3,5].map(k=>{
  const channel=n=>parseInt(colours[n].slice(k,k+2),16)
  return Math.round(channel(j)+(x-j)*(channel(j+1)-channel(j)))
 })
 return `rgb(${rgb})`
}
const plans=ids.map(insertionPlans)
const percent=t=>100*t/horizon+'%'
const clock=t=>t.toFixed(2)+' s'

const meter=(label,x,ratio)=>`<div><small>${label}</small><strong>${x}</strong><div class="track"><div style="width:${100*ratio}%"></div></div></div>`
const windowText=w=>`${w.start.toFixed(2)}–${w.end.toFixed(2)} s`
const compare=rows.map(({windows,area,prob},i)=>`<div class="gapline">
 <b>G${i}</b>
 <div><small>Opportunity window</small><strong>${windows.map(windowText).join(', ')||'Unavailable'}</strong>
 <div class="track">${windows.map(w=>`<div style="margin-left:${percent(w.start)};width:${percent(w.end-w.start)}"></div>`).join('')}</div></div>
 ${meter('Accumulated opportunity',area.toFixed(3),area/Math.max(1,...rows.map(r=>r.area)))}
 ${meter('Target-gap probability',(prob*100).toFixed(2)+'%',prob)}</div>`).join('')

export const experiment=`<div class="insert">
 <div class="phase"><div class="tag">I / Identify the objective</div><h4>Which gap would you aim for?</h4>
 <p>The teal vehicle needs to enter the lower lane before the completion boundary. Traffic in that lane is moving more slowly, allowing the vehicle to catch up with gaps further ahead.</p>
 <div class="origin"></div>
 <small>Choose a gap between two consecutive vehicles in the target lane.</small>
 <div class="picks">${ids.map(i=>`<button aria-pressed="false">G${i}</button>`).join('')}<strong aria-live="polite"></strong><button class="test" disabled>Test my choice →</button></div></div>
 <div class="phase trial"><div class="tag">II / Evaluate future opportunities</div><h4>When does a gap become an opportunity?</h4>
 <div class="indicators"><strong></strong><span></span></div>
 <div class="moving"></div>
 <div class="run"><button>Play</button><button>Replay</button><input type="range" min="0" max="${horizon}" step="any" value="0" aria-label="Elapsed time in seconds"><span></span></div>
 <p class="status"></p>
 <strong>Is a larger gap always a better opportunity?</strong>
 <p>A wider gap offers more space, but the vehicle must reach it before the boundary. Select a cell to inspect the traffic at a possible completion time.</p>
 <div class="timeline"><div class="bands"></div><div class="ticks"></div></div>
 <div class="scale"><span>Unavailable</span><span>Low</span><i></i>High opportunity</div>
 <div class="factors"></div>${scores}</div>
 <div class="phase inference"><div class="tag">III / Infer the target gap</div>
 <h4>Which gap is the driver most likely to pursue?</h4>
 <p>Both the strength of an opportunity and how long it lasts matter. Compare the four gaps over the same approach.</p>
 <div class="gapline headings"><b>Gap</b><b>Opportunity window</b><b>Accumulated opportunity</b><b>Target-gap probability</b></div>
 ${compare}
 <p>${rows.some(r=>r.prob)?'G2 is wider, but G1 remains available for longer. Both are competitive targets.':'No target is currently available.'}</p>
 ${targetMath}
 <small>Next, explore how the driver could pursue the leading target.</small></div></div>`

function scene(i,t,plan,initial){
 const w=matchMedia('(max-width:600px)').matches?500:900
 const sx=w/144,sy=w===500?7:12,X=x=>(x+17-6.7*t)*sx,Y=y=>75+(y-lane/2)*sy
 const vehicle=(x,y,c)=>car(X(x),Y(y),c,L*sx/40,W*sy/20)
 const b=X(boundary),ego=state(plan,t)
 let a=`<rect y="${75-lane*sy}" width="100%" height="${lane*sy}" fill="#eff3f7"/><rect y="75" width="100%" height="${lane*sy}" fill="#e1f3f0"/>
 <text x="2" y="17">Travel →</text><text x="${b}" y="17" text-anchor="end">Completion boundary</text>`
 a+=path(`M0 75H${w}`,grey,1,'stroke-dasharray="9 7"')
 for(const k of ids){
  const {left,right,mid,space}=gap(k,t)
  if(k===i)a+=`<rect x="${X(left)}" y="76" width="${space*sx}" height="${lane*sy-1}" fill="#a3ded7"/>`
  a+=path(`M${X(left)} 124v5H${X(right)}v-5`,k===i?teal:grey,k===i?3:1)
  a+=`<text x="${X(mid)}" y="149" text-anchor="middle">G${k}</text>`
  if(initial)a+=`<rect data-gap="${k}" x="${X(left)}" y="76" width="${space*sx}" height="78" fill="transparent"/>`
 }
 a+=path(`M${b} 22V127`,'#405977',2,'stroke-dasharray="4 4"')
 if(!initial&&t>0){
  a+=path(Array.from({length:51},(_,j)=>{
   const {x,y}=state(plan,t*j/50)
   return (j?'L':'M')+X(x)+' '+Y(y)
  }).join(' '),teal,2)
 }
 starts.forEach((_,j)=>a+=vehicle(centre(j,t),lane,grey))
 return svg(a+vehicle(ego.x,ego.y,teal),`Target lane below. ${i<0?'Choose a gap':'Target G'+i}. ${clock(t)}`,w,157)
}

export function connect(root){
 const get=s=>root.querySelector(s)
 const play=get('.run button'),slider=get('input'),test=get('.test'),bands=get('.bands')
 let chosen=null,frame=null,time=0
 const active=()=>chosen??1
 let inspecting=true
 ids.forEach(i=>{
  const row=document.createElement('div')
  row.innerHTML=`<b>G${i}</b>`
  times.forEach(t=>{
   const {value}=inspect(i,t)
   const btn=document.createElement('button')
   btn.title=`G${i} · ${clock(t)} · ${value===null?'Unavailable':'Opportunity '+value.toFixed(3)}`
   btn.setAttribute('aria-label',btn.title)
   btn.style.background=shade(value)
   btn.onclick=()=>select(i,t)
   btn.onfocus=()=>{if(btn.matches(':focus-visible'))select(i,t)}
   btn.onpointerenter=e=>{if(!e.buttons&&e.pointerType==='mouse'&&frame===null&&inspecting)select(i,t)}
   row.append(btn)
  })
  bands.append(row)
 })
 get('.ticks').innerHTML=times.map(t=>`<span>${Number.isInteger(t)?t:''}</span>`).join('')+'<b>Time ahead (s)</b>'
 function factors(i,t){
  const {space,acc,comp,value}=inspect(i,t),w=rows[i].windows
  const reason=!w.length?'No feasible opportunity within the available distance.':t<w[0].start?'Not yet reachable.':'No longer reachable.'
  get('.factors').innerHTML=`<strong>G${i} · ${clock(t)} ahead · ${space.toFixed(2)} m gap</strong>
   <div>${meter('Gap acceptability',acc.toFixed(3),acc)}
   ${meter('Completion feasibility',comp.toFixed(3),comp)}
   <div><small>Opportunity</small><strong>${value===null?'Unavailable':value.toFixed(3)}</strong></div></div>
   ${value===null?`<small>${reason}</small>`:''}`
 }
 function draw(t){
  time=t
  const i=active(),plan=inspecting?null:plans[i].plan,{x}=state(plan,t)
  slider.value=t
  get('.run span').textContent=clock(t)
  get('.moving').innerHTML=scene(i,t,plan,false)
  get('.indicators span').textContent=`${Math.max(0,boundary-x-L/2).toFixed(1)} m remaining`
  const column=inspecting?times.indexOf(t):-1
  bands.classList.toggle('point',column<0)
  bands.style.setProperty('--now',column<0?100*Math.min(1,(2*t+.5)/times.length)+'%':100*column/times.length+'%')
  if(inspecting){
   play.textContent='Play insertion'
   get('.status').textContent='Inspecting opportunity · Reference speed 16 m/s.'
   factors(i,t)
   return
  }
  get('.factors').innerHTML='<small>Select a cell to inspect opportunities along the reference motion.</small>'
  let status=`Approaching G${i}.`
  if(plan){
   if(t>=plan.T)status=`G${i} reached at ${clock(plan.T)} with ${(boundary-plan.end-L/2).toFixed(1)} m remaining.`
   else if(t>plan.T-duration)status=`Changing lanes into G${i}.`
   else if(Math.abs(gap(i,t).mid-x)<3)status=`Adjusting speed to stay alongside G${i}.`
  }else if(t>=horizon)status=`No feasible insertion was found for G${i} before the boundary.`
  else status+=` Its centre is ${(gap(i,t).mid-x).toFixed(1)} m ahead.`
  get('.status').textContent='Insertion test · '+status
 }
 function pause(){cancelAnimationFrame(frame);frame=null;play.textContent='Play'}
 function start(t){
  pause();inspecting=false;draw(t)
  const origin=performance.now()-1000*t
  function tick(now){
   if(!root.isConnected)return pause()
   draw(Math.min(horizon,Math.max(0,(now-origin)/1000)))
   if(time>=horizon)pause()
   else frame=requestAnimationFrame(tick)
  }
  play.textContent='Pause'
  frame=requestAnimationFrame(tick)
 }
 function select(i,t=0){
  pause();inspecting=true;chosen=i
  get('.origin').innerHTML=scene(i??-1,0,null,true)
  test.disabled=i===null
  get('.picks strong').textContent=i===null?'':`Your target: G${i}`
  get('.indicators strong').textContent=i===null?'Example · G1':`Your target: G${i}`
  ids.forEach(k=>{
   get('.picks').children[k].setAttribute('aria-pressed',k===i)
   const row=bands.children[k]
   row.classList.toggle('current',k===active())
   root.querySelectorAll('.inference .gapline:not(.headings)')[k].classList.toggle('current',k===active())
  })
  draw(t)
 }
 ids.forEach(k=>get('.picks').children[k].onclick=()=>select(k))
 get('.origin').onclick=e=>{if(e.target.hasAttribute('data-gap'))select(+e.target.dataset.gap)}
 test.onclick=()=>{
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  select(chosen);inspecting=false;play.textContent="Play";draw(0)
  get('.trial').scrollIntoView({behavior:reduce?'instant':'smooth'})
  if(!reduce)start(0)
 }
 play.onclick=()=>frame!==null?pause():start(inspecting||time>=horizon?0:time)
 get('.run button:nth-child(2)').onclick=()=>start(0)
 slider.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();pause();draw(Math.min(horizon,Math.max(0,time+(['ArrowRight','ArrowUp'].includes(e.key)?.05:-.05))))
  }
 }
 slider.oninput=()=>{pause();draw(+slider.value)}
 select(null)
}

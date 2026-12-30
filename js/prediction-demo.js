import {experiment,connect,rows} from './insertion-visuals.js'
import {profiles} from './models/motion-profiles.js'
import {predict,pose} from './models/hierarchy.js'
import {starts,centre,gap,boundary,L,W,lane} from './models/insertion-demo.js'
import {best} from './models.js'
import {player} from './prediction-visuals.js'
import {svg,path,car,teal,grey,blue,table,dot} from './visualisation.js'

const prior=rows.map(r=>r.prob),g=best(prior)
const names=['Prepare','Change lane']
const pct=x=>(100*x).toFixed(2)+'%'
const num=x=>x.toFixed(3)
const bar=(x,c)=>`<div class="track"><div style="width:${100*x}%;background:${c}"></div></div>`
const phase=(title,q,body)=>`<div class="phase"><div class="tag">${title}</div><h4>${q}</h4>${body}</div>`
const buttons=(cls,items)=>`<div class="picks ${cls}">${items.map(x=>`<button>${x}</button>`).join('')}</div>`
const more=(title,body)=>`<details><summary>${title}</summary>${body}</details>`
const colour=p=>!p.valid?grey:p.start<5?teal:blue

function frame(paths,selected,t){
 const w=matchMedia('(max-width:600px)').matches?500:900
 const sx=w/205,X=x=>(x+16)*sx,Y=y=>46+y*13
 const {left,space,mid}=gap(selected.g,t)
 const vehicle=(x,y,c)=>car(X(x),Y(y),c,L*sx/40,W*13/20)
 let art=`<rect y="23" width="100%" height="46" fill="#eff3f7"/><rect y="69" width="100%" height="47" fill="#e1f3f0"/>
 <rect x="${X(left)}" y="70" width="${space*sx}" height="45" fill="#a3ded7"/>
 <text x="${X(mid)}" y="136" text-anchor="middle">G${selected.g}</text>
 <text x="${X(boundary)}" y="16" text-anchor="end">Completion boundary</text>`
 art+=path(`M0 69H${w}`,grey,1,'stroke-dasharray="7 6"')+path(`M${X(boundary)} 19V118`,grey,2,'stroke-dasharray="4 4"')
 for(const p of [...paths.filter(p=>p!==selected),selected]){
  const end=paths.length===1?5:p.stop
  const line=(from,to)=>Array.from({length:81},(_,k)=>{
   const {x,y}=pose(p,from+(to-from)*k/80)
   return (k?'L':'M')+X(x)+' '+Y(y)
  }).join(' ')
  const c=colour(p),weight=p===selected?3.5:1.6
  art+=path(line(0,Math.min(5,end)),c,weight,p.valid?'':'opacity=".8"')
  if(end>5)art+=path(line(5,end),c,weight,'stroke-dasharray="4 4" opacity=".65"')
  const {x,y}=pose(p,end)
  if(p.valid)art+=dot(X(x),Y(y),c,3)
 }
 starts.forEach((_,i)=>art+=vehicle(centre(i,t),3.6,grey))
 const s=pose(selected,t)
 art+=vehicle(s.x,s.y,selected.valid?colour(selected):teal)
 const hit=selected.firstContactTime!=null&&t>=selected.firstContactTime
 if(hit)art+=marker(selected,t,X,Y,5)
 return svg(art,`G${selected.g}, ${selected.id}, ${names[Number(selected.start<5)]}, ${selected.reason||"feasible"} at ${t.toFixed(2)} seconds`,w,144)
}

const amber='#9b511e'
function marker(p,t,X,Y,r){
 const {x,y}=pose(p,t),cx=X((x+centre(p.contactVehicle,t))/2),cy=Y((y+lane)/2)
 return path(`M${cx-r} ${cy-r}l${2*r} ${2*r}m0 -${2*r}l-${2*r} ${2*r}`,amber,2.5)
}

// Detail follows the subject, using the same clock and rectangular footprints.
function detail(p,t){
 const {x,y,v,a,ay}=pose(p,t),done=t>=p.stop
 const X=u=>240+24*(u-x),Y=h=>44+24*h
 const vehicle=(u,h,c)=>car(X(u),Y(h),c,L*24/40,W*24/20).replace('rx="5"','rx="0"')
 const line=X(boundary)
 let art='<rect width="480" height="87.2" fill="#eff3f7"/><rect y="87.2" width="480" height="87.2" fill="#e1f3f0"/>'
 art+=path('M0 87.2H480',grey,1,'stroke-dasharray="7 5"')
 starts.forEach((_,i)=>art+=vehicle(centre(i,t),lane,grey))
 art+=vehicle(x,y,teal)
 let title=t<p.start?'Preparing':'Changing lanes',note='Close-up · Subject vehicle in teal'
 if(p.reason==='Completion boundary'){
  art+=path(`M${line} 0V175`,amber,2,'stroke-dasharray="6 4"')
  note=`${Math.max(0,boundary-x-L/2).toFixed(2)} m to the boundary`
  if(done){
   const end=pose(p,p.T),front=X(end.x+L/2)
   const tail=Array.from({length:25},(_,k)=>{
    const q=pose(p,t+(p.T-t)*k/24)
    return (k?'L':'M')+X(q.x)+' '+Y(q.y)
   }).join(' ')
   art+=`<rect x="${line}" y="86" width="${front-line}" height="88" fill="#f5ce92" opacity=".54"/>
    <rect x="${X(end.x-L/2)}" y="${Y(end.y-W/2)}" width="${24*L}" height="${24*W}" stroke="${amber}" stroke-width="2" stroke-dasharray="6 4" fill="#fff" fill-opacity=".38"/>`
   art+=path(tail,amber,2,'stroke-dasharray="3 4"')
   art+=path(`M${line} 27V90M${front} 27V110M${line} 47H${front}`,amber,1.6)
   art+=`<g style="font:16px Segoe UI"><text x="${line-6}" y="20" text-anchor="end">Completion boundary</text><text x="${front+6}" y="20">Planned finish</text>
    <text x="${line-8}" y="54" text-anchor="end">${((front-line)/24).toFixed(2)} m beyond the boundary</text></g>`
   title='Completion boundary exceeded'
   note=`The front reaches the line at ${t.toFixed(2)} s. The dashed outline shows the planned finish at ${p.T.toFixed(2)} s.`
  }
 }else if(p.reason.endsWith('clearance')){
  const rear=p.reason==='Rear clearance'
  if(t>=p.firstViolationTime){
   title='Insufficient '+p.reason.toLowerCase()
   note=`Required clearance lost at ${p.firstViolationTime.toFixed(2)} s.`
   if(p.firstContactTime!==null)note+=' The original motion continues to show the consequence.'
   else note+=` Longitudinal clearance: ${(rear?x-centre(p.g,t)-L:centre(p.g+1,t)-x-L).toFixed(2)} m.`
  }
  if(done&&p.firstContactTime!==null){
   title='Contact with the '+(p.contactVehicle<=p.g?'rear':'front')+' vehicle'
   note=`Clearance lost at ${p.firstViolationTime.toFixed(2)} s. First contact at ${t.toFixed(2)} s.`
   art+=`<rect x="${X(centre(p.contactVehicle,t)-L/2)}" y="${Y(lane-W/2)}" width="${24*L}" height="${24*W}" fill="none" stroke="${amber}" stroke-width="1.5"/>`
   art+=marker(p,t,X,Y,6)
  }
 }else if(done){
  title=p.reason
  note=p.reason==='Lateral limit'?`Lateral acceleration reaches ${ay.toFixed(2)} m/s².`:
   Math.abs(a)>3.6?`Acceleration reaches ${a.toFixed(2)} m/s².`:`Speed reaches ${v.toFixed(2)} m/s.`
 }
 return `<div class="failure" style="max-width:480px;margin:12px auto;min-height:230px"><strong>${p.id} · ${title}</strong>${svg(art,title,480,175)}<small>${note}</small></div>`
}

function preview(root,paths,p){
 root.innerHTML='<div></div>'
 player(root.firstChild,p.stop,p.id,time=>{
  // Range controls can serialise their maximum with reduced precision.
  const t=time>=p.stop-1e-9?p.stop:time
  return frame(paths,p,t)+(p.valid?'':detail(p,t))
 })
 root.querySelector('input').step='any'
 if(!p.valid&&!matchMedia('(prefers-reduced-motion: reduce)').matches)root.querySelector('.run button').click()
}

// Counts from the same 48 manoeuvre observations used to fit each safety weight.
const observedChanges=[30,11]
const features=['Mean speed','Longitudinal comfort','Lateral comfort','Front clearance preference','Rear clearance preference']
const signed=(label,x,limit,c)=>`<div class="signed"><span>${label}</span><div><i style="background:${c};left:${50+50*Math.min(x,0)/limit}%;width:${50*Math.abs(x)/limit}%"></i></div><span>${num(x)}</span></div>`
function split(a,b,x,c,d){
 return `<div class="balance"><span>${a}</span><span>${b}</span></div><div class="stack"><i style="background:${c};width:${100*x}%"></i><i style="background:${d};width:${100*(1-x)}%"></i></div>`
}
function flow(b,i){
 const valid=b.paths.filter(p=>p.valid),failed=b.paths.filter(p=>!p.valid)
 const segments=(title,paths,key)=>`<div class="stage"><strong>${title}</strong><div class="stack">${paths.map(p=>`<span data-part="${p.valid?p.id:'Failed'}" style="width:${100*p[key]}%;background:${p.valid?(i?teal:blue):grey};opacity:${p.valid && p===valid[1] ? .56 : 1}"></span>`).join('')}</div><div class="shares">${paths.map(p=>`<span style="width:${100*p[key]}%">${p.id}${p.valid?'':' ×'} ${pct(p[key])}</span>`).join('')}</div></div>`
 const outcomes=[...failed,...valid].map(p=>p.valid?p:{...p,mass:p.mu})
 return segments('Physical proposal',[...failed,...valid],'mu')+
 '<div class="conditional">'+segments('Learned trajectory likelihood',valid,'likelihood')+
 '<small>Conditional on feasible execution.</small></div>'+
 segments('Outcome probabilities',outcomes,'mass')+
 `<small>Failed execution retains its original share. The learned likelihoods divide the remaining ${pct(b.valid)} between feasible paths.</small>`
}
function learning(pair,h){
 const profile=profiles[h],t=profile.theta,n=observedChanges[h]
 return `<div class="learned"><div class="twins"><div><strong>Learned motion preferences</strong>
 ${features.map((label,k)=>signed(label,profile.w[k],.5,'#245578')).join('')}
 <small>Standardised weights · ${profile.count} observed motion choices</small></div>
 <div><strong>Observed manoeuvres</strong>
 ${split('Prepare '+(48-n),'Change lane '+n,1-n/48,blue,teal)}
 <strong>CPT criterion weights · θ = ${num(t)}</strong>
 ${split('Efficiency '+((1-t)*100).toFixed(1)+'%','Safety '+(t*100).toFixed(1)+'%',1-t,'#476689','#73bdb3')}</div></div>`+
 more('How are driving preferences learned?',`<p>Motion history → IRL weights. Within each manoeuvre, the model compares observed continuations with alternatives on a common scale. It multiplies each feasible path’s proposal share by the exponential of its reward, then normalises within that branch.</p>`+
 `<p>Comfort uses negative mean squared acceleration. Proximity uses negative inverse distance to each gap boundary vehicle.</p>
 <p>Manoeuvre history → CPT safety weight. A regularised fit uses 48 observed actions, averaging over possible targets in each scene. Only θ varies. The other five valuation parameters stay fixed.</p>`)+
 `</div><div class="prospects"><h5>How does a physical proposal become an outcome probability?</h5>
 ${buttons('flowChoice',names)}<div class="massFlow"></div></div>`+
 more('Inspect outcomes and probabilities',table(['Path','Reward','Probability','Speed (m/s)','Safety'],pair.flatMap((b,i)=>[...b.paths.filter(p=>p.valid).map(p=>[p.id,num(p.reward),pct(p.mass),num(p.eff),pct(p.safe)]),[names[i]+' failure','—',pct(b.failed),'0','0%']]))+
 '<p>Efficiency is mean speed over five seconds. Safety is the share of time without a projected closing conflict within 3.5 seconds with either gap vehicle. Both outcomes are zero for failure.</p>')+
 `<div class="values"><h5>How would the driver value these outcomes?</h5>
 <p><strong>Cumulative Prospect Theory</strong> evaluates each manoeuvre relative to the most likely feasible execution of the alternative.</p>
 <div class="twins">${pair.map((b,i)=>{
  const c=i?teal:blue
  return `<div><strong style="color:${c}">${names[i]}</strong>${signed('Weighted efficiency',(1-t)*b.eff,1.2,c)}${signed('Weighted safety',t*b.safe,1.2,c)}${signed('Overall valuation',b.total,1.2,c)}</div>`
 }).join('')}</div>`+
 more('Inspect reference points and valuations',pair.map((b,i)=>`${names[i]} is evaluated relative to ${b.ref.id}. `).join('')+table(['Action','Reference','Speed value','Safety value','Total'],pair.map((b,i)=>[names[i],b.ref.id+' · '+b.ref.eff.toFixed(2)+' m/s · '+pct(b.ref.safe),num(b.eff),num(b.safe),num(b.total)]))+
 '<p>Differences are scaled by 10 m/s for speed and one for safety. The model applies cumulative decision weights, combines values using θ and converts them to choice probabilities with a softmax.</p><a href="#explain">Explore the decision model in Study 2 →</a>')+'</div>'
}

function joint(f){
 const a=best(f.marginal),j=best(f.supported)
 const matrix=table(['Gap',...names,'Target probability'],[...f.joint.map((row,k)=>['G'+k,...row.map((x,i)=>x?`<button data-pair="${2*k+i}" style="background:rgba(${i?"0,126,128":"35,91,177"},${x})" aria-label="G${k} ${names[i]} ${pct(x)}">${pct(x)}</button>`:'—'),pct(f.supported[k])]),['All gaps',...f.marginal.map(pct),'100%']],'matrix')
 return matrix+`<p>Leading target <strong>G${j}</strong> · Leading marginal action <strong>${names[a]}</strong> · Highest joint probability <strong>G${f.selected.g} + ${names[f.pair%2]}</strong></p>
 <p>${2*j+a!==f.pair?'The largest row and column totals do not identify the largest individual cell here. ':''}Select a cell to inspect its branch. A dash means no supported combination.</p><div class="inspectBranch"></div>`
}

export default function prediction(el){
 el.innerHTML=`<div class="study-three">${experiment}<div class="hierarchy">`+
 phase('IV / Generate candidate trajectories','How could the driver pursue the intended gap?',`
 <p>Start with G${g}, the leading target. The driver can prepare in the current lane or start changing lanes within five seconds. Check each plan through to completion.</p>
 <div class="candidates"></div><div class="trialPath"></div>
 <small>Dashed extensions show the planned motion beyond the five-second forecast.</small>
 <p class="pathInfo"></p><div class="support"></div>`)+
 phase('V / Learn and evaluate driving behaviour','How do experience and preferences shape the decision?',`
 <h5>Which trajectories resemble the driver’s behaviour?</h5>
 <p><strong>Maximum Entropy Inverse Reinforcement Learning</strong> (MaxEnt IRL) uses observed motion to infer how drivers balance progress, comfort and proximity to other vehicles.</p>
 <p>Switch histories to compare the likelihoods of feasible paths within each manoeuvre for G${g}.</p>
 ${buttons('histories',['History A','History B'])}<div class="learning"></div><div class="actions"></div>`)+
 phase('VI / Predict the next action and motion','Where will the driver go, what will they do, and how will they move?',`
 <p>Keep every target with a feasible action. Multiply its supported probability by the probability of each action given that target.</p>
 <div class="joint"></div><div class="final"></div>`)+'</div></div>'
 const get=s=>el.querySelector(s)
 connect(get('.insert'))
 const group=(cls,fn,first=0)=>{
  const list=get(cls).querySelectorAll('button')
  list.forEach((b,i)=>b.onclick=()=>{
   list.forEach(x=>x.setAttribute('aria-pressed',x===b))
   fn(i)
  })
  list[first].onclick()
 }
 let action=1,inspected
 function highlight(){
  get('.learning').querySelectorAll('[data-part="Failed"]').forEach((node,i)=>{
   node.style.outline=!inspected.valid&&action===Number(inspected.start<5)?'2px solid '+amber:''
  })
 }
 const initial=predict(prior,profiles[0]).branches[g]
 const paths=initial.flatMap(b=>b.paths)
 get('.candidates').innerHTML=buttons('paths',paths.map(p=>p.id+(p.valid?'':' ×')))
 get('.paths').querySelectorAll('button').forEach((btn,k)=>{
  const p=paths[k]
  btn.style.setProperty('--path',colour(p))
  btn.setAttribute('aria-label',p.id+' '+names[Number(p.start<5)]+' · '+(p.reason||'Feasible'))
 })
 group('.paths',k=>{
  const p=paths[k]
  get('.pathInfo').textContent=`${p.id} · ${names[Number(p.start<5)]} · Start ${p.start.toFixed(2)} s · Planned finish ${p.T.toFixed(2)} s · ${p.valid?'Feasible':'Rejected at '+p.firstViolationTime.toFixed(2)+' s · '+p.reason}`
  inspected=p
  highlight()
  preview(get('.trialPath'),paths,p)
 },paths.findIndex(p=>p.valid))
 get('.support').innerHTML=more('How much execution support remains?',`<p>Each candidate represents an interval of target positions relative to the gap centre. Wider intervals carry more proposal mass. Each interval takes the result of its representative path.</p>
 ${initial.map((b,i)=>{let edge=-3
 return `<strong>${names[i]} · offsets (m)</strong><div class="cells">${b.paths.map(p=>{
 const from=edge
 edge+=6*p.mu
 return `<span style="width:${100*p.mu}%;border-color:${colour(p)}">${p.id}<br>${+from.toFixed(2)} to ${+edge.toFixed(2)}</span>`
 }).join('')}</div>`
 }).join('')}`+
 table(['Path','Start (s)','Duration (s)','Peak acceleration¹','Proposal'],paths.map(p=>[p.id,p.start.toFixed(2),p.duration.toFixed(2),num(p.peak),pct(p.mu)]))+`<small>${initial.map((b,i)=>names[i]+" valid "+pct(b.valid)+", failed "+pct(b.failed)).join(" · ")}<br>¹ Signed longitudinal acceleration at the largest magnitude (m/s²), up to the end of the trace.</small>`)
 group('.histories',h=>{
  const f=predict(prior,profiles[h])
  if(!f.selected){get('.joint').textContent='No feasible prediction.';get('.final').replaceChildren();return}
  get('.learning').innerHTML=learning(f.branches[g],h)
  group('.flowChoice',i=>{
   action=i
   get('.massFlow').innerHTML=flow(f.branches[g][i],i)
   highlight()
  },action)
  const changes=best(f.conditional[g])!==best(predict(prior,profiles[1-h]).conditional[g])
  get('.actions').innerHTML=`<h5>Manoeuvre prediction</h5><div class="twins">${names.map((s,i)=>`<div><strong>${s} given G${g} · ${pct(f.conditional[g][i])}</strong>${bar(f.conditional[g][i],i?teal:blue)}</div>`).join('')}</div><p>Under the same traffic conditions, the two histories ${changes?'favour different manoeuvres':'give different probabilities to the same leading manoeuvre'} for G${g}.</p>`
  get('.joint').innerHTML=joint(f)
  const cells=[...get('.matrix').querySelectorAll('button')]
  group('.matrix',k=>{
   const id=+cells[k].dataset.pair,j=Math.floor(id/2),a=id%2,b=f.branches[j][a]
   get('.inspectBranch').innerHTML=`<strong>Inspecting G${j} · ${names[a]} given G${j}: ${pct(f.conditional[j][a])}</strong><br><small>${b.paths.map(p=>p.id+' '+(p.valid?pct(p.likelihood):'failed')).join(' · ')}</small>`+buttons('branchPaths',b.paths.map(p=>p.id+(p.valid?'':' ×')))+'<div class="branchPreview"></div>'
   get('.branchPaths').querySelectorAll('button').forEach((btn,i)=>btn.style.setProperty('--path',colour(b.paths[i])))
   group('.branchPaths',i=>preview(get('.branchPreview'),b.paths,b.paths[i]),b.paths.indexOf(b.mode))
  },cells.findIndex(c=>+c.dataset.pair===f.pair))
  const p=f.selected
  get('.final').innerHTML=`<h5>Five-second motion forecast</h5>
  <strong style="color:${f.pair%2?teal:blue}">G${p.g} · ${names[f.pair%2]} · ${p.id}</strong>
  <p>Maximum-likelihood trajectory within the selected branch. ${f.branches.flat()[f.pair].paths.filter(q=>q.valid).length===1?p.id+' is the only feasible trajectory in this branch.':''} Conditional likelihood · ${pct(p.likelihood)}</p>
  <p>${p.start>=5?'The vehicle stays in its lane during the forecast.':`The lane change starts at ${p.start.toFixed(2)} s and finishes at ${p.T.toFixed(2)} s.`}</p><div></div>`
  player(get('.final div'),5,'Forecast',t=>frame([p],p,t))
 })
}

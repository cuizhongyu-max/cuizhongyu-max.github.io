import data from './diagnosis-data.js'
import {edges,predict,motion,speeds,stats,reference,trafficOffsets} from './diagnosis.js'
const colours=['#007871','#325fa4','#975920']
const labels=['Early','Middle','Late']
const names=[['Starts in target lane',''],['Density','veh/km'],['Mean speed','m/s'],['Speed SD','m/s'],['Mean |lateral speed|','m/s'],['Mean front gap','m'],['Peak inverse TTC','s⁻¹'],['Lane-change share',''],['Keeping · speed','m/s'],['Changing · speed','m/s'],['Keeping · gap','m'],['Changing · gap','m'],['Changing · |lateral speed|','m/s'],['Keeping · inverse TTC','s⁻¹']]
const definitions=[
  'Whether the vehicle starts in the target lane.',
  'Number of vehicles per kilometre per lane.',
  'Average longitudinal speed.',
  'Standard deviation of longitudinal speed.',
  'Average magnitude of lateral speed.',
  'Average longitudinal gap to the vehicle ahead.',
  'Maximum inverse time to collision when approaching the vehicle ahead.',
  'Proportion of observation time spent changing lanes.',
  'Average longitudinal speed during lane keeping.',
  'Average longitudinal speed during lane changing.',
  'Average front gap during lane keeping.',
  'Average front gap during lane changing.',
  'Average magnitude of lateral speed during lane changing.',
  'Average inverse time to collision during lane keeping.',
]
const fmt=(x,j)=>j===0?(x?'Yes':'No'):j===7?(100*x).toFixed(1)+'%':x.toFixed(j===6||j===13?3:2)+' '+names[j][1]
const pct=x=>(100*x).toFixed(1)+'%'
const signed=x=>(x>0?'+':'')+(100*x).toFixed(2)
const step=(n,t,q)=>`<div class="d-step"><span class="tag"><span class="d-index">${["I","II","III","IV","V"][n-1]}</span> / ${t}</span><h4>${q}</h4></div>`
const car=(x,y,c)=>`<g transform="translate(${x} ${y})" fill="${c}"><rect x="-14" y="-7" width="28" height="14" rx="4"/><path fill="#16354a" d="M-9 -5H7L10 -3V3L7 5H-9Z"/><rect x="-6" y="-4" width="10" height="8"/><path stroke="white" d="M11 -5v3m0 4v3"/></g>`
const road=`<div class="d-road-label"><span>Upstream observation</span><span>Downstream divergence</span></div>
<svg viewBox="0 0 780 158" role="img" aria-label="Upstream paths reach the required lower lane before the dashed boundary. Three alternatives then leave the mainline at different positions along the same ramp.">
<path fill="#eaf0f4" d="M0 22H780V98H0Z"/><path fill="#ddf0ed" d="M0 60H780V98H0Z"/>
<path fill="#e1eaf1" d="M340 98H680Q728 98 780 115V153Q680 130 540 130Q420 130 340 98"/>
<path stroke="#fff" stroke-width="2" stroke-dasharray="12 8" d="M0 60H780M340 98H680"/>
<path stroke="#687c8c" stroke-dasharray="5 4" d="M316 4V139"/>
<path fill="none" stroke="#17364b" stroke-width="3" d="M20 41H95C165 41 150 79 225 79H316"/>
${car(63,41,'#007871')}${[397,510,627].map((x,i)=>`<path d="M316 79H${x-45}C${x} 79 ${x} 117 ${x+45} 117Q706 117 768 133" fill="none" stroke="${colours[i]}" stroke-width="3"/><circle cx="${x}" cy="98" r="6" fill="${colours[i]}"/>`).join('')}
</svg>
<div class="d-road-label d-boundary"><span>Completion boundary</span><span>${labels.map((l,i)=>`<b style="color:${colours[i]}">${l}</b>`).join(' · ')}</span></div>`
function dots(group){
  const pile=[]
  const marks=data.points.map(d=>{
    const x=12+d*3.2,i=edges.filter(v=>d>v).length
    let b=0; while(pile[b]?.some(v=>Math.abs(v-x)<8))b++
    ;(pile[b]??=[]).push(x)
    return {x,n:b+1,c:group?colours[i]:'#627c93'}
  })
  const h=pile.length*9+14
  return `<svg viewBox="0 0 600 ${h}" role="img" aria-label="Diverging positions, increasing from left to right. ${group?'Grouped by nearest centre.':'Unclassified.'}">
  ${group?edges.map(d=>`<path d="M${12+d*3.2} 0v${h}" stroke="#536779" stroke-dasharray="4 3"/>`).join(''):''}
  ${marks.map(m=>`<circle cx="${m.x}" cy="${h-m.n*9}" r="3.6" fill="${m.c}"/>`).join('')}</svg>`
}
function track(scene,b,t){
  const v=motion(scene,b,t),X=position=>96+3*position
  const tail=Array.from({length:61},(_,i)=>motion(scene,b,t*i/60)).map((u,i)=>X(u.x-12*t*i/60)+','+(24+42*u.lane)).join(' ')
  const {gap,adjacent}=reference(v.offset)
  return `<strong>Vehicle ${b?'B':'A'} · ${[['Stay and follow','Leave and return'],['Remain outside','Move towards the target lane']][scene][b]}</strong>
  <svg viewBox="0 0 660 90" role="img" aria-label="Vehicle ${b?'B':'A'} · ${v.action} at ${t.toFixed(1)} seconds">
  <path fill="#eaf0f5" d="M0 3H660V87H0Z"/><path fill="#ddf0ed" d="M0 45H660V87H0Z"/>
  <path stroke="#fff" stroke-width="2" stroke-dasharray="14 10" stroke-dashoffset="${36*t}" d="M0 45H660"/>
  <polyline points="${tail}" stroke="${colours[b]}" fill="none" stroke-width="3"/>
  ${trafficOffsets.map(x=>car(X(x+4*t),66,'#91a4b5')).join('')}
  ${car(X(v.x-12*t),24+42*v.lane,colours[b])}</svg>
  <small>${v.action} · ${v.speed.toFixed(1)} m/s · ${v.x.toFixed(0)} m travelled · ${adjacent?'Alongside a target-lane vehicle · ':''}${gap==null?'No target-lane vehicle ahead':'Next vehicle fully ahead in target lane: '+gap.toFixed(1)+' m net'}</small>`
}
const modes=['Whole trajectory','By manoeuvre','Combined']
const descriptions=['The model summarises motion and spacing across the full observation period.','The model separates lane keeping from lane changing to capture differences between the two actions.','The model combines overall patterns with manoeuvre-specific features.']
const family=[
 ['Traffic context','Starting lane and traffic density show how much room drivers may have to manoeuvre.'],
 ['Longitudinal motion','Mean speed describes progress. Its standard deviation distinguishes steady travel from changes in pace.'],
 ['Lateral motion','Mean absolute lateral speed captures sideways movement even when a driver returns to the original lane.'],
 ['Vehicle interactions','The mean gap to the vehicle ahead distinguishes close following from more widely spaced travel.'],
 ['Conflict exposure','Inverse time to collision (TTC) rises as a driver closes faster on a smaller gap. It is zero when the gap is not closing.'],
 ['Manoeuvre structure','The proportion of time spent changing lanes distinguishes brief manoeuvres from sustained lateral movement.']]
const options=(key,items,active)=>`<div class="controls">${items.map((v,i)=>`<button data-${key}="${i}" aria-pressed="${i===active}">${v}</button>`).join('')}</div>`
function example(split){
 const rows=speeds.map(stats)
 return `<div class="d-duo">${speeds.map((v,i)=>`<div><strong>Vehicle ${i?'B':'A'}</strong>
 <div class="d-bars">${v.map((x,j)=>`<div><b>${x} m/s</b><i style="height:${x*2}px;background:${split&&j===1?colours[1]:colours[0]}"></i>${j*4}–${(j+1)*4} s${split?'<span>'+['Keep','Change','Keep'][j]+'</span>':''}</div>`).join('')}</div>
 ${split?`<p>Changing <b>${rows[i][5]} m/s</b> · Keeping <b>${rows[i][6]} m/s</b></p>`:''}</div>`).join('')}</div>
 <p>Both vehicles · Mean ${rows[0][0]} m/s · Range ${rows[0][1]}–${rows[0][2]} m/s · SD ${rows[0][3].toFixed(2)} m/s · Distance ${rows[0][4]} m</p>
 ${split?'<p class="highlight">Vehicle A travelled faster during the lane change, but Vehicle B travelled faster while keeping its lane. How we represent behaviour determines what a model can learn from it.</p>':''}`
}
function analysis(pair,k){
 const cases=data.pairs[pair],pred=cases.map(c=>predict(c.x,k))
 const rows=data.cols[k].map(j=>[j,...cases.map(c=>c.sh[k][1][j])])
 rows.sort((a,b)=>Math.abs(b[1])+Math.abs(b[2])-Math.abs(a[1])-Math.abs(a[2]))
 const main=rows.slice(0,5)
 main.push([-1,...[1,2].map(i=>rows.slice(5).reduce((s,r)=>s+r[i],0))])
 const scale=Math.max(.01,...main.flatMap(r=>r.slice(1).map(Math.abs)))
 const features=j=>j<0?'Other features':names[j][0]
 const strongest=i=>rows.filter(row=>row[i+1]>0).sort((a,b)=>b[i+1]-a[i+1])[0]
 const chart=i=>`<div><strong>Vehicle ${i?'B':'A'} · Late ${(100*pred[i][2]).toFixed(2)}%</strong>
 <p>Baseline ${pct(cases[i].sh[k][0])}</p>
 ${main.map(r=>{
 const j=r[0],x=r[i+1],w=Math.abs(x)*50/scale
 return `<details class="d-effect"><summary><span>${features(j)}</span><b>${signed(x)} pp</b></summary>
 <div>${j<0?'Sum of remaining contributions':fmt(cases[i].x[j],j)} · ${x===0?'No change':x>0?'Raises':'Lowers'} the late-class estimate${x?' by '+Math.abs(x*100).toFixed(2)+' percentage points':''}.</div></details>
 <div class="d-axis" aria-hidden="true"><i style="background:${x<0?colours[2]:colours[0]};left:${x<0?50-w:50}%;width:${w}%"></i></div>`
 }).join('')}</div>`
 return `<p>Decision trees estimate the probabilities of early, middle and late divergence.</p><p>${descriptions[k]} All three use starting lane and traffic density.</p>
 <details><summary>Inspect the ${rows.length} model inputs</summary>
 <table><thead><tr><th>Feature</th><th>A</th><th>B</th></tr></thead><tbody>${data.cols[k].map(j=>`<tr><td>${features(j)}</td>${cases.map(c=>`<td>${fmt(c.x[j],j)}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <small>Keeping and changing denote phase means. Speed SD describes variation over the full observation. Density is per lane.</small></details>
 <details class="d-definitions"><summary>Feature definitions</summary>
 <table><thead><tr><th scope="col">Feature</th><th scope="col">Definition</th></tr></thead>
 <tbody>${data.cols[k].map(j=>`<tr><td>${features(j)}</td><td>${definitions[j]}</td></tr>`).join('')}</tbody></table>
 <small>A zero value is assigned to lane-changing features when no lane change occurs.</small></details>
 <div class="d-duo">${pred.map((ps,i)=>`<div><strong>${i?'B':'A'} · ${[['Stay and follow','Leave and return'],['Remain outside','Move towards the target lane']][pair][i]}</strong>
 <p>Observed late · ${cases[i].dp.toFixed(1)} m<br>Predicted ${labels[ps.indexOf(Math.max(...ps))].toLowerCase()}</p>
 ${ps.map((p,j)=>`<div class="d-prob">${labels[j]}<span><i style="width:${100*p}%;background:${colours[j]}"></i></span>${pct(p)}</div>`).join('')}</div>`).join('')}</div>
 <h4>${k===2?'Similar predictions. Different explanations.':'What shapes the late-divergence prediction?'}</h4>
 <p>SHAP shows how each feature shifts the probability of late divergence. Left decreases it, right increases it. Select a feature to see its value.</p>
 <div class="d-duo">${chart(0)}${chart(1)}</div>
 <small>Common scale ±${(scale*100).toFixed(2)} percentage points (pp).</small>
 <p class="highlight">${k===2?[0,1].map(i=>{
   const row=strongest(i)
   return `Vehicle ${i?'B':'A'} · `+(row?`Largest upward contribution: <strong>${features(row[0])}</strong> (${signed(row[i+1])} pp).`:'No feature increases the late-class estimate.')
 }).join(' '):'Changing the representation changes the evidence available to the model. Compare with Combined.'}</p>
 <details><summary>How does SHAP explain a prediction?</summary>
 <p>Start with the baseline probability and add each feature’s contribution in percentage points to reach the predicted probability. Both charts highlight the same five features with the greatest combined absolute impact. “Other features” combines the remaining contributions.</p></details>`
}
export default function behaviour(el){
 let scene=0,k=2,t=16,frame=0,last=0,group=false,split=false
 const q=s=>el.querySelector(s)
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 el.className='study-one'
 el.innerHTML=`<p><strong>Same outcome. Different driving processes.</strong> I use vehicle trajectories to study how drivers reach similar exit positions through different manoeuvres.</p>

 ${step(1,'Define the outcome','Where does the vehicle leave the motorway?')}
 <p>The <strong>diverging position</strong> is where a vehicle leaves the motorway mainline to follow the exit ramp. Can its earlier driving behaviour help us anticipate where it will diverge?</p>
 ${road}
 <p>Entering the shaded target lane prepares a vehicle for the exit. The coloured dots show where it subsequently leaves the mainline. Only the upstream history is used for prediction.</p>
 <h5>From continuous positions to outcome classes</h5><div class="d-points" aria-live="polite"></div><button data-group>Group similar positions</button>
 <details><summary>How are the outcome groups identified?</summary>
 <p>K-means groups nearby diverging positions into three regions. Labelling them early, middle and late turns a continuous position into a classification problem.</p></details>
 ${step(2,'Compare driving processes','How can drivers pursue the same objective differently?')}
 ${options('scene',['Already in the target lane','Approaching from another lane'],scene)}
 <div class="d-tracks"></div>
 <div class="d-player"><button data-play>Play</button><button data-replay>Replay</button><button data-seek="0">Start</button><button data-seek="16">End</button><b id="d-time"></b></div>
 <input aria-label="Observation time in seconds" type="range" min="0" max="16" value="16" step=".05">
 <small>Trails show relative motion. The gap is measured to the next vehicle fully ahead in the target lane.</small>
 <p class="d-comment"></p>
 ${step(3,'Represent the behaviour','What information is lost when we summarise a journey?')}
 <h5>Same statistics. Different behaviours.</h5>
 <p>Each bar shows the mean speed over four seconds. Which vehicle travelled faster during its lane change?</p>
 <button data-split aria-pressed="false">Separate by manoeuvre</button><div class="d-example"></div>
 <details><summary>What does the model observe? · Six feature families</summary>${family.map(([a,b])=>`<p><strong>${a}</strong> — ${b}</p>`).join('')}<small>Explore the inputs for each model below.</small></details>
 ${step(4,'Interpret the prediction','Can upstream behaviour predict the downstream outcome?')}
 <p class="d-case"></p>${options('mode',modes,k)}
 <div class="d-analysis"></div>
 ${step(5,'From diagnosis to decision modelling','What questions remain unanswered?')}
 <p>The patterns reveal how drivers differ. What shapes their choices, and how do those choices translate into motion?</p>
 <div class="d-duo"><div><strong>Already in the target lane</strong><p>Why would a driver temporarily leave a lane they ultimately need to return to?</p><a href="#explain">Explore decision modelling →</a></div>
 <div><strong>Approaching from another lane</strong><p>How does a driver decide which gap to pursue, when to change lanes and how to move?</p><a href="#predict">Explore motion prediction →</a></div></div>`
 function plot(){
   q('.d-points').innerHTML=dots(group)+`<small>${group?'Early → Middle → Late':'Earlier divergence → Later divergence'}</small>`
   q('[data-group]').textContent=group?'Show continuous positions':'Group similar positions'
   q('[data-group]').setAttribute('aria-pressed',group)
 }
 function draw(){
   q('.d-tracks').innerHTML=[0,1].map(b=>track(scene,b,t)).join('')
   q('input').value=t
   q('#d-time').textContent=t.toFixed(1)+' / 16 s'
 }
 function refresh(){
   q('.d-comment').textContent=scene?'Vehicle A stays outside the target lane during this observation. Vehicle B moves into it.':'Both vehicles start in the required lane. Watch how one passes the slower vehicle and returns further ahead.'
   q('.d-case').textContent=(scene?'Starting outside the target lane':'Starting in the target lane')+' · Both vehicles diverged late. Would the model predict the same outcome for each?'
   const definitionsOpen=q('.d-definitions')?.open
   q('.d-analysis').innerHTML=analysis(scene,k)
   if(definitionsOpen) q('.d-definitions').open=true
   for(const b of el.querySelectorAll('[data-mode],[data-scene]'))b.setAttribute('aria-pressed',b.hasAttribute('data-mode')?+b.dataset.mode===k:+b.dataset.scene===scene)
 }
 function stop(){cancelAnimationFrame(frame);frame=0;q('[data-play]').textContent='Play'}
 function tick(now){
   if(!el.isConnected)return
   if(now>last&&(!reduced||now-last>=500)){t=Math.min(16,t+(now-last)/1000);last=now;draw()}
   if(t<16)frame=requestAnimationFrame(tick);else stop()
 }
 function play(){if(t>=16)t=0;draw();last=performance.now();frame=requestAnimationFrame(tick);q('[data-play]').textContent='Pause'}
 q('input').oninput=e=>{stop();t=+e.target.value;draw()}
 el.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   const d=b.dataset
   if('scene'in d){stop();scene=+d.scene;t=0;draw();refresh()}
   if('mode'in d){k=+d.mode;refresh()}
   if('group'in d){group=!group;plot()}
   if('seek'in d){stop();t=+d.seek;draw()}
   if('play'in d)frame?stop():play()
   if('replay'in d){stop();t=0;play()}
   if('split'in d){split=!split;b.setAttribute('aria-pressed',split);b.textContent=split?'Show whole journey':'Separate by manoeuvre';q('.d-example').innerHTML=example(split)}
 }
 plot();draw();refresh();q('.d-example').innerHTML=example(false)
 return stop
}

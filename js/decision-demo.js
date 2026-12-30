import {formulation,identifier} from './formulation.js'
import {compare,defaults,value,weight} from './models/cpt.js'
export function balance(theta){
 const safety=Math.round(theta*100)
 return `<div class="vbalance"><span>Efficiency ${100-safety}%</span><span>Safety ${safety}%</span></div>
 <div class="vbar"><i style="width:${100*(1-theta)}%"></i></div>`
}
import {svg,car,path,label,dot,teal,blue} from './visualisation.js'
export const drivers=[
 ['Alex','Efficiency-oriented',.4,1.6,'Alex places greater emphasis on the potential benefit of saving time.'],
 ['Emma','Safety-oriented',.8,1.6,'Emma values a comfortable safety margin more highly. Her valuation curves are identical to Alex’s.'],
 ['James','Loss-averse',.4,4,'James keeps Alex’s safety–efficiency balance. Only the loss side of his value function changes.']
]
const linear={alpha:1,beta:1,loss:1,gamma:1,delta:1}
const pct=x=>Math.round(x*100)+'%', num=x=>x.toFixed(3).replace('-','−')
const table=(heads,rows)=>`<table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`
const step=(n,t,q)=>`<div class="vstep"><span class="tag">${n} / ${t}</span><h4>${q}</h4></div>`
export function road(selected=-1){
 return svg(`<rect width="700" height="60" fill="#edf2f5"/><rect y="60" width="700" height="60" fill="#def4ef"/>
 ${path('M0 60H700 M606 0V120','#8197aa',1.5,'stroke-dasharray="7 6"')}
 ${label(650,95,'Exit →')}${label(546,19,'Return by →')}
 ${path('M55 90H263',teal,4,selected===1?'opacity=".22"':'')}
 ${path('M55 90 C150 90 130 30 228 30 H380 C470 30 462 90 554 90',blue,4,selected===0?'opacity=".22"':'')}
 ${car(55,90,teal,1.25)}${car(325,90)}${label(325,117,'Slower vehicle')}
 ${selected!==1?dot(263,90):''}${selected!==0?dot(554,90,blue):''}`, 'Follow behind the slower vehicle or pass in the adjacent lane and return before the dashed boundary.',700,122)
}
const choices=['Follow','Overtake']
export function outcomes(pair){
 return table(['Choice','Time advantage','Safety margin','Probability'],pair.flatMap(({points},i)=>points.map(([x,y,p])=>[choices[i],(x>0?'+':'')+x+' s',y.toFixed(2),pct(p)])))
}
function distribution(pair,k){
 const x=v=>45+305*(k?v:(v+5)/12),ref=x(k?.5:0)
 return svg(path(`M${ref} 27V203`,'#687e91',1.4,'stroke-dasharray="4 4"')+label(ref,16,'Reference '+(k?'0.5':'0 s'))+
 pair.map(({points},i)=>{
 const y=96+i*101,c=i?blue:teal
 return label(48,y-68,choices[i])+path(`M34 ${y}H362`,'#a6bac5',1)+points.map(r=>{
 const a=x(r[k]),b=y-62*r[2]
 return path(`M${a} ${y}V${b}`,c,5)+dot(a,b,c,4)+label(a,b-10,pct(r[2]))+label(a,y+18,k?r[k].toFixed(2):r[k]+' s')
 }).join('')
 }).join(''),k?'Distribution of safety margins':'Distribution of time advantages',392,224)
}
function curve(q,prob){
 const X=x=>prob?100+200*x:205+104*x,Y=y=>prob?227-200*y:91-27*y
 function line(fn,c,dash=''){
 return path(Array.from({length:301},(_,i)=>{
 const x=prob?i/300:(i-150)/100
 return (i?'L':'M')+X(x)+' '+Y(fn(x))
 }).join(''),c,2.6,dash)
 }
 const axis=path(`M${X(0)} 25V232 M${X(prob?0:-1.5)} ${Y(0)}H${X(prob?1:1.5)}`,'#98acb8',1)
 return svg(label(200,15,prob?'Weighted cumulative probability':'Perceived value')+axis+
 (prob?[0,.5,1]:[-1,0,1]).map(x=>label(X(x),prob?245:110,x)).join('')+
 (prob?[.5,1]:[-4,-2,1]).map(y=>label(X(0)-16,Y(y)+4,y)).join('')+
 (prob?line(p=>weight(p,q.gamma),teal)+(q===linear?'':line(p=>weight(p,q.delta),blue,'stroke-dasharray="6 4"')):
 line(z=>value(z,q),teal)+label(77,60,'Losses')+label(325,123,'Gains')+label(269,43,'Reference')+dot(205,91,teal,4))+
 line(x=>x,'#82909d','stroke-dasharray="3 5"')+label(200,269,prob?'Probability':'Relative outcome'),prob?'Cumulative weighting for gains and losses':'Value relative to the reference point',400,278)
}
const buttons=(key,items)=>`<div class="vbuttons">${items.map((x,i)=>`<button data-${key}="${i}" aria-pressed="false">${x}</button>`).join('')}</div>`
const indexed=x=>`<msub><mi>${x}</mi><mi>i</mi></msub>`
function headerMath(text){
 return text.replace(/([φu])\(zᵢ\)|([xpzπ])ᵢ/g,(_,fn,x)=>fn
   ?`<math><mi>${fn}</mi><mo>(</mo>${indexed('z')}<mo>)</mo></math>`
   :`<math>${indexed(x)}</math>`)
}
function weightLine(sign,after,before){
 const op=x=>`<msup><mi>ω</mi><mo>${sign}</mo></msup><mo>(</mo><mn>${x}</mn><mo>)</mo>`
 return `<math><msubsup><mi>π</mi><mi>i</mi><mo>${sign}</mo></msubsup><mo>=</mo>${op(after)}<mo>−</mo>${op(before)}</math>`
}
function worked(rows,q,safety){
 const a=rows.find(r=>r.z!==0&&r.before>0&&r.p>0)||
   rows.find(r=>r.z<0&&safety)||rows.filter(r=>r.z!==0).sort((l,r)=>r.p-l.p)[0]
 const gain=a.z>=0,k=gain?q.gamma:q.delta, sign=gain?'⁺':'⁻'
 const X=p=>42+200*p,Y=p=>228-200*weight(p,k)
 const start=a.before,end=a.cumulative,low=Y(start),high=Y(end)
 const guide=p=>path(`M${X(p)} 228V${Y(p)}H260 M42 ${Y(p)}H${X(p)}`,'#90a9b9',1,'stroke-dasharray="4 4"')
 const curve=path(Array.from({length:201},(_,i)=>(i?'L':'M')+X(i/200)+' '+Y(i/200)).join(''),teal,2.6)
 const tick=(p,t)=>`<text x="${X(p)}" y="250" text-anchor="middle">P<tspan baseline-shift="sub" font-size="12">${t}</tspan></text>`
 const chart=svg(label(178,16,'Weighted cumulative probability')+
   path('M42 28V228H242','#8199ac',1.3)+label(24,34,'1')+label(24,232,'0')+label(246,220,'1')+
   guide(start)+guide(end)+curve+dot(X(start),low,blue,4)+dot(X(end),high,blue,4)+
   path(`M254 ${low}H266 M260 ${low}V${high} M254 ${high}H266`,blue,2)+
   label(307,(low+high)/2,'πᵢ'+sign)+label(307,(low+high)/2+19,'≈ '+a.pi.toFixed(4))+
   (end-start<.28?label(110,251,'Before '+start.toFixed(2)+' → after '+end.toFixed(2)):tick(start,'before')+tick(end,'after'))+label(144,279,'Cumulative probability'),
   `Weighted cumulative probability. The vertical difference from ${weight(start,k).toFixed(4)} to ${weight(end,k).toFixed(4)} gives a decision weight of ${a.pi.toFixed(4)}.`,360,290)
 const better=rows.find(r=>gain?r.z>a.z:r.z<a.z)
 const raw=x=>safety?x.toFixed(2):x+' s'
 return {a,html:`<div class="vworked"><div><strong>How is a decision weight calculated?</strong>
 <p>${safety?'Safety margin':'Time advantage'} ${raw(a.x)} is a ${gain?'gain':'loss'} relative to ${raw(safety?.5:0)}.
 Dividing the difference by ${raw(safety?.5:5)} gives <math><mi>z</mi></math> = ${a.z.toFixed(2)}.</p>
 <p>${better?`The ${gain?'better':'worse'} outcome (${raw(better.x)}) already accounts for ${pct(start)} of the probability.`:`This is the ${gain?'best gain':'worst loss'}, so accumulation starts at zero.`}
 Adding ${pct(a.p)} brings the cumulative probability to ${pct(end)}.</p>
 <p>With <math><mi>${gain?'γ':'δ'}</mi></math> = ${k.toFixed(2)}, the vertical difference gives the decision weight.</p>
 ${weightLine(gain?'+':'−',end.toFixed(2),start.toFixed(2))}<br>
 <span class="varithmetic">≈ ${weight(end,k).toFixed(4)} − ${weight(start,k).toFixed(4)} ≈ ${a.pi.toFixed(4)}</span>
 <p><math><mi>φ</mi><mo>(</mo><mn>${a.z.toFixed(2)}</mn><mo>)</mo><mo>≈</mo><mn>${a.v.toFixed(4)}</mn></math><br>Contribution ≈ ${a.term.toFixed(4)}</p></div>${chart}</div>`}
}

export default function decision(el){
 el.className='vdecision'
 const base=compare(7,.12,.4,defaults,2)
 el.innerHTML=step('I','MAKE A DECISION','Would you overtake?')+`
 <p>You are approaching your exit behind a slower vehicle. Overtaking could save time, but you would need to return to your original lane before reaching the exit.</p>
 <div class="vroad">${road()}</div><strong>What would you do?</strong>
 ${buttons('pick',['Stay and follow','Overtake and return'])}
 ${step('II','REPRESENT UNCERTAIN OUTCOMES','What could happen next?')}
 <p>A decision changes the distribution of possible outcomes. Overtaking offers a 73% chance of saving seven seconds and a 12% chance of losing five.</p>
 <div class="vgrid"><div><b>Potential time advantage</b>${distribution(base,0)}</div><div><b>Safety margin</b>${distribution(base,1)}</div></div>
 <small>A higher safety margin means more clearance from an unfavourable driving condition. The index has no units.</small>
 <details><summary>See the paired outcomes</summary><p>Each row gives the probability of one combination of time and safety.</p>${outcomes(base)}</details>
 ${step('III','MODEL HUMAN PREFERENCES','Do we value gains and losses equally?')}
 <p>Measure time relative to 0 seconds and safety relative to 0.5. Divide the differences by 5 seconds and 0.5 respectively to put both on a common scale.</p>
 ${buttons('method',['Expected Utility Theory (EUT)','Cumulative Prospect Theory (CPT)'])}
 <div class="vprofile">
 <div class="vdrivers"><strong>Explore three drivers</strong>
 ${buttons('driver',drivers.map(([n,t])=>`${n}<small>${t}</small>`))}</div>
 <div class="vexplain"></div></div>
 <div class="vgrid vplots"></div>
 <small class="vkey">Grey dots mark linear valuation and objective probability. <b>Teal</b> shows value or gain weighting. <strong class="vblue">Blue dashes</strong> show loss weighting. All three drivers use the same probability weighting.</small>
 <details data-maths class="vformula"><summary>Mathematical formulation</summary><div class="vequations"></div></details>
 <details data-maths><summary>Model parameters</summary><div class="vparams"></div></details>
 <details data-maths><summary>Show calculation</summary>
 <label>Inspect <select>${['Follow · Efficiency','Follow · Safety','Overtake · Efficiency','Overtake · Safety'].map(x=>`<option>${x}</option>`).join('')}</select></label>
 <div class="vscale">
 <math display="block"><msub><mi>z</mi><mi>i</mi></msub><mo>=</mo><mfrac><mrow><msub><mi>x</mi><mi>i</mi></msub><mo>−</mo><mi>r</mi></mrow><mi>s</mi></mfrac></math>
 <span></span></div>
 <p class="vorder"></p>
 <div class="vcalc"></div></details>
 ${step('IV','COMPARE INDIVIDUAL DECISIONS','Why do different drivers choose differently?')}
 <div class="vresult" aria-live="polite"></div>
 <div class="vcompare"><div class="vsummary"><b>Three drivers, one situation</b>
 ${table(['Driver','Safety weight θ','Loss aversion λ','Preferred decision'],drivers.map(([n,,t,l])=>{
   const [follow,pass]=compare(7,.12,t,{...defaults,loss:l},2)
   const highlight=(v,ref)=>v===ref?v.toFixed(2):`<strong>${v.toFixed(2)}</strong>`
   return [n,highlight(t,drivers[0][2]),highlight(l,drivers[0][3]),choices[+(pass.total>follow.total)]]
 }))}</div>
 <div class="vpairs">
 <p><strong>Alex and Emma · Same situation. Different priorities.</strong><br>Only the safety weight changes. Giving safety greater weight reverses the preferred decision.</p>
 <p><strong>Alex and James · Same priorities. Different sensitivity to loss.</strong><br>Both give safety and efficiency the same weights. Greater sensitivity to losses leads James to choose differently.</p>
 <p><strong>Emma and James · Same decision. Different reasons.</strong><br>Emma prioritises safety, while James is more sensitive to losses. Both choose to follow.</p>
 <strong>If two drivers make the same decision for different reasons, would they still make the same decision in a new situation?</strong></div></div>
 <button data-explore>Explore individual preferences under CPT →</button>
 ${step('V','LEARN FROM OBSERVED CHOICES','Can a model learn how you decide?')}
 <div class="vlearn"></div>
 <div class="vstep">Understanding a driver’s preferred action is only part of the problem. How does that intention unfold into a specific manoeuvre and trajectory?<p><a href="#predict">Explore motion prediction →</a></p></div>`
 const get=s=>el.querySelector(s)
 let driver=0,cpt=1
 let shownMethod
 function render(){
 if(shownMethod!==cpt){
   get('.vequations').innerHTML=formulation(cpt)
   shownMethod=cpt
 }
 const [name,,priority,loss,desc]=drivers[driver],theta=cpt?priority:.4,q=cpt?{...defaults,loss}:linear
 const pair=compare(7,.12,theta,q,2)
 for(const [key,index] of [['driver',driver],['method',cpt]])el.querySelectorAll('[data-'+key+']').forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
 for(const s of ['.vdrivers','.vcompare','.vkey'])get(s).hidden=!cpt
 get('[data-explore]').hidden=!!cpt
 get('.vresult').previousElementSibling.querySelector('h4').textContent=cpt?'Why do different drivers choose differently?':'Which option has the higher expected utility?'
 get('.vexplain').innerHTML=(cpt?`<p>${desc}</p>`:`<strong>Linear utility benchmark</strong><p>With linear utility and objective probabilities, expected utility equals the expected normalised outcome. Safety and efficiency have fixed weights.</p>`)+
 `<div class="vmetrics"><span>Safety weight <b>θ = ${theta.toFixed(2)}</b></span><span>Loss aversion <b>λ = ${q.loss.toFixed(2)}</b></span></div>${balance(theta)}`
 get('.vplots').innerHTML='<div><b>Value function</b>'+curve(q,false)+'</div><div><b>Probability weighting function</b>'+curve(q,true)+'</div>'
 get('.vparams').innerHTML=table(['Parameter','Meaning','Setting'],['Sensitivity to gains','Sensitivity to losses','Loss aversion','Probability weighting for gains','Probability weighting for losses','Relative importance of safety'].map((t,i)=>[`<math><mi>${'αβλγδθ'[i]}</mi></math>`,t,[q.alpha,q.beta,q.loss,q.gamma,q.delta,theta][i]]))
 const j=get('select').selectedIndex,r=pair[j>>1][j%2?'safe':'eff']
 const traceOpen=get('.vcalc details')?.open
 get('.vscale span').innerHTML=j%2?'Reference point <math><mi>r</mi></math> = 0.5 · Scale <math><mi>s</mi></math> = 0.5':'Reference point <math><mi>r</mi></math> = 0 s · Scale <math><mi>s</mi></math> = 5 s'
 get('.vorder').textContent=cpt?'CPT transforms normalised outcomes through the value function and derives decision weights from cumulative probabilities.':'With linear utility, decision weights equal objective probabilities and utility equals the normalised outcome.'
 const heads=['Outcome xᵢ','Probability pᵢ','Normalised outcome zᵢ','Decision weight πᵢ',cpt?'Value φ(zᵢ)':'Utility u(zᵢ)','Contribution']
 const compact=['xᵢ','pᵢ','zᵢ','πᵢ',cpt?'φ(zᵢ)':'u(zᵢ)','Product']
 const example=cpt?worked(r.rows,q,j%2):null
 const trace=r.rows.filter(a=>a!==example?.a).map(a=>{
   const gain=a.z>=0, sign=gain?'+':'−', k=gain?q.gamma:q.delta
   const four=x=>x.toFixed(4)
   const calculation=cpt?`${weightLine(sign,num(a.cumulative),num(a.before))}<br>
    <span class="varithmetic">≈ ${four(weight(a.cumulative,k))} − ${four(weight(a.before,k))} ≈ ${four(a.pi)}</span>`:`<math>${indexed('π')}<mo>=</mo>${indexed('p')}<mo>=</mo><mn>${num(a.p)}</mn></math>`
   return `<p>${a.x} → relative ${num(a.relative)} → normalised ${num(a.z)}<br>${calculation}</p>`
 }).join('')
 get('.vcalc').innerHTML=table(heads.map((h,i)=>`<span aria-label="${h}" title="${h}"><span class="vlong">${headerMath(h)}</span><span class="vshort">${headerMath(compact[i])}</span></span>`),r.rows.map(a=>[j%2?a.x.toFixed(2):a.x+' s',pct(a.p),num(a.z),num(a.pi),num(a.v),num(a.term)]))+
 `<b class="vtotal">${cpt?'Cumulative prospect value':'Expected utility'} · <math>${identifier(cpt?'CPV':'EU')}<mo>=</mo><mn>${num(r.score)}</mn></math></b><details ${traceOpen?'open':''}><summary>Trace the weights</summary>${example?.html||''}${trace}</details>`
 const diff=pair[1].total-pair[0].total
 get('.vresult').innerHTML=`<h4>Decision value · ${cpt?name:'EUT'}</h4>
 ${pair.map(({total:t},i)=>`<div class="vscore">${choices[i]}<div><i style="left:${30+Math.min(0,t)*100}%;width:${Math.abs(t)*100}%"></i></div><b>${num(t)}</b></div>`).join('')}
 <small>Bars start at zero. Each score adds two weighted contributions.</small>
 ${table(['Choice','Efficiency × (1 − θ)','Safety × θ'],pair.map((a,i)=>[choices[i],num((1-theta)*a.eff.score),num(theta*a.safe.score)]))}
 <p><b>${cpt?name+(Math.abs(diff)<.02?' narrowly':'')+' prefers to':'The benchmark favours the option to'} ${diff>0?'overtake and return':'stay and follow'}.</b></p>`
 }
 const collapse=()=>el.querySelectorAll('[data-maths], [data-maths] details').forEach(panel=>panel.open=false)
 get('select').selectedIndex=1
 get('select').onchange=render
 el.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if('explore'in d){
   collapse()
   cpt=1
   render()
   get('[data-driver="'+driver+'"]').focus({preventScroll:true})
   get('.vprofile').scrollIntoView({block:'start'})
 }else if('pick'in d){
 get('.vroad').innerHTML=road(+d.pick)
 el.querySelectorAll('[data-pick]').forEach(x=>x.setAttribute('aria-pressed',x===b))
 }else if('driver'in d||'method'in d){
 if(+d.driver===driver||+d.method===cpt)return
 collapse()
 if('driver'in d)driver=+d.driver
 else cpt=+d.method
 render()
 }
 })
 render()
}

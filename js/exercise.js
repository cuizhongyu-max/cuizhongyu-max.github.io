import {trials,unseen,infer} from './models/inference.js'
import {compare,defaults} from './models/cpt.js'
import {svg,path,label} from './visualisation.js'
import {balance,road,outcomes} from './decision-demo.js'

export default function exercise(el){
 const root=el.querySelector('.vlearn')
 let answers=[],estimate
 const actions=['Follow','Overtake']
 const pct=x=>(100*x).toFixed(1)+'%'
 const button=(text,i)=>`<button data-answer="${i}">${text}</button>`
 function posterior(){
 const max=Math.max(...estimate.post)
 return `<div class="vposterior"><b>What have we learnt about your preferences?</b><div class="vestimate">Estimated safety weight <b>θ = ${estimate.mean.toFixed(2)}</b>${balance(estimate.mean)}</div>
 ${svg(estimate.post.map((p,i)=>path(`M${20+i*4} 117v-${100*p/max}`,'#007871',3)).join('')+path(`M${20+400*estimate.mean} 5v114`,'#102944',2)+label(20,136,'0')+label(220,136,'θ = 0.5')+label(420,136,'1'),'Posterior support for each safety weight',440,145)}
 <div class="vbalance"><span>Greater emphasis on efficiency</span><span>Greater emphasis on safety</span></div>
 <p>Taller bars indicate stronger support. The vertical line marks the posterior mean. ${estimate.weak?'Your answers give limited evidence for a single preference.':''}</p>
 <details><summary>How are choices used?</summary><p>Start with equal support for 101 safety weights from 0 to 1. Keep α = ${defaults.alpha}, β = ${defaults.beta}, λ = ${defaults.loss}, γ = ${defaults.gamma} and δ = ${defaults.delta} fixed. A larger overtaking advantage makes overtaking more likely under a logistic choice rule. Each answer updates support through Bayes’ rule. The next prediction averages choice probabilities over the full distribution.</p></details></div>`
 }
 function ask(){
 const n=answers.length
 if(n===6)estimate=infer(answers)
 const [g,r,m]=trials[n]||unseen
 root.innerHTML=(n===6?posterior():'')+`<div class="vtrial"><h4>${n===6?'One more decision.':'Decision '+(n+1)+' of 6'}</h4>
 ${road()}<p>Overtaking offers a ${pct(.85-r)} chance of saving ${g} seconds with a safety margin of ${m}. There is a ${pct(r)} chance of losing five seconds with a margin of 0.12. Following offers the same outcomes throughout.</p>
 <details><summary>Compare all outcomes</summary>${outcomes(compare(g,r,.5,defaults,2,m))}</details>
 <div class="vbuttons">${actions.map(button).join('')}</div></div>`
 }
 root.onclick=e=>{
 const b=e.target.closest('[data-answer]')
 if(!b)return
 const a=+b.dataset.answer
 if(a===2){answers=[];estimate=null;ask()}
 else if(answers.length<6){answers.push(a);ask()}
 else{
 const p=estimate.after
 root.querySelector('.vtrial').innerHTML=`<h4>Your choice · ${actions[a]}</h4><p>Model prediction · <b>${actions[+(p>.5)]}</b></p><p>Follow ${pct(1-p)} · Overtake ${pct(p)}</p>${button('Try again',2)}`
 }
 root.querySelector('button').focus({preventScroll:true})
 root.scrollIntoView({block:'nearest'})
 }
 root.innerHTML=`<strong>Can I predict your next decision?</strong><p>So far, we have assigned preferences to different drivers. What if we worked backwards and inferred your preferences from the choices you make?</p><p>Your six choices help the model estimate how much importance you place on safety relative to efficiency.</p>${button('Try it yourself',2)}`
}

import exercise from './exercise.js'
import {email,linkedin,papers,demos} from './content.js'
import {$,illustration} from './visualisation.js'
import behaviour from './behaviour-demo.js'
import decision from './decision-demo.js'
import prediction from './prediction-demo.js'
$('#art').innerHTML=illustration()
document.querySelectorAll('.links').forEach(e=>e.innerHTML=`<a href="mailto:${email}"><svg aria-hidden="true" viewBox="0 0 20 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="1" y="1" width="18" height="14" rx="2"/><path d="M1 2l9 7 9-7"/></svg>${email}</a><a href="${linkedin}">LinkedIn ↗</a>`)
$('ol').innerHTML=papers.map(([title,journal,status,authors,url],i)=>`<li id="paper${i+1}"><strong>${title}</strong><br><span>${authors}</span><br><em>${journal}</em><small>${status} ${url?'<a href="'+url+'">DOI ↗</a>':''}</small></li>`).join('')
const slugs=['observe','explain','predict']
const focus=['Behavioural diagnosis','Decision-making under uncertainty','Joint intention and motion prediction']
const methods=['Machine learning · Model interpretation','Behavioural theory · Preference modelling','Probabilistic inference · Trajectory generation']
const questions=['What distinguishes driving behaviours?','How do drivers evaluate alternatives?','How are intentions translated into motion?']
$('#tabs').innerHTML=slugs.map((slug,i)=>`<button id="${slug}"><b>${['DIAGNOSE','MODEL','PREDICT'][i]}</b><span class="study-query">${questions[i]}</span><span>${focus[i]}</span><small>${methods[i]}</small></button>`).join('')
const list=$('ol')
list.insertAdjacentHTML('beforebegin','<h3>Accepted for publication</h3>')
const pending=document.createElement('ol')
pending.start=2
pending.append(...Array.from(list.children).slice(1))
list.after(pending)
pending.insertAdjacentHTML('beforebegin','<h3>Under editorial consideration</h3>')
let stopObservation
function show(i){
 stopObservation?.()
 stopObservation=undefined
 const [title,subtitle,q,skills,paper]=demos[i]
 Array.from($('#tabs').children).forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
 $('article').innerHTML=`<div class="row"><h3>${title} · ${subtitle}</h3></div><h4>${q}</h4><div id="demo"></div><div class="skills">${skills}</div><a href="#paper${paper}">Related publication ↓</a>`
 if(i===0)stopObservation=behaviour($('#demo'))
 else [null,decision,prediction][i]($('#demo'))
 if(i===1)exercise($('#demo'))
}
Array.from($('#tabs').children).forEach((b,i)=>b.onclick=()=>{
  if(location.hash!=='#'+b.id) history.pushState(null,'','#'+b.id)
  show(i)
})
function route(){
  const i=slugs.indexOf(location.hash.slice(1))
  if(i>=0){show(i);$('#research').scrollIntoView()}
}
show(Math.max(0,slugs.indexOf(location.hash.slice(1))))
addEventListener('hashchange',route)
if(slugs.includes(location.hash.slice(1))) $('#research').scrollIntoView()
function nav(){
 const id=innerHeight+scrollY>=document.body.scrollHeight-2?'contact':[...document.querySelectorAll('section')].filter(e=>e.getBoundingClientRect().top<130).pop()?.id||'about'
 document.querySelectorAll('nav div a').forEach(a=>a.classList.toggle('active',a.hash==='#'+id))
}
addEventListener('scroll',nav);nav()

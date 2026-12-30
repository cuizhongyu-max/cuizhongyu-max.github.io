import {$,slider,read} from './visualisation.js'
export const pct=v=>v>0&&v<.0005?'<0.05%':(100*v).toFixed(1)+'%'
export const fmt=x=>Number(x.toFixed(3)).toString()
export const options=(id,names,i=0)=>`<div class="controls" id="${id}">${names.map((s,k)=>`<button aria-pressed="${i===k}">${s}</button>`).join('')}</div>`
export function choose(id,fn){
  const buttons=[...$('#'+id).children]
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(v=>v.setAttribute('aria-pressed',v===b))
    fn(i)
  })
}
export const timer=(max,t,name)=>`<div class="timer"><button id="play">Play</button><button id="restart">Restart</button>${slider('time',name,0,max,.1,t,' s')}</div>`
export function playback(update){
  let frame,start
  const range=$('#time'),play=$('#play')
  function stop(){cancelAnimationFrame(frame);frame=null;play.textContent='Play'}
  function tick(now){
    if(!range.isConnected)return
    range.value=Math.min(+range.max,(now-start)/1000)
    update()
    if(+range.value>=+range.max)stop()
    else frame=requestAnimationFrame(tick)
  }
  play.onclick=()=>{
    if(frame)return stop()
    if(range.value===range.max)range.value=0
    start=performance.now()-1000*range.value
    play.textContent='Pause'
    frame=requestAnimationFrame(tick)
  }
  range.oninput=()=>{stop();update()}
  $('#restart').onclick=()=>{stop();range.value=0;update()}
  return stop
}

export const $=s=>document.querySelector(s)
export const teal='#007e80',blue='#235bb1',grey='#849aaa'
export const svg=(content,title,w=900,h=230)=>`<svg role="img" aria-label="${title}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`
export const path=(d,c=teal,width=3,attrs='')=>`<path d="${d}" stroke="${c}" stroke-width="${width}" fill="none" stroke-linecap="round" ${attrs}/>`
export const dot=(x,y,c=teal,r=5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
export const label=(x,y,t)=>`<text x="${x}" y="${y}" text-anchor="middle">${t}</text>`
export function car(x,y,c=grey,s=1,sy=null){
  return `<g class="${sy?'vehicle':'icon'}" transform="translate(${x} ${y}) scale(${s} ${sy??s})">
  <path d="M-15 -10h8v20h-8zM8 -10h7v20H8z" fill="#142b40"/>
  <rect x="-20" y="-10" width="40" height="20" rx="5" stroke="${sy?'none':'white'}" fill="${c}"/>
  <path d="M-14 -6H7L12 -4V4L7 6H-14Z" fill="#142b40"/>
  <rect x="-10" y="-5" width="14" height="10" rx="2" fill="${c}"/>
  <path d="M17 -6v4m0 4v4" stroke="white" stroke-width="2"/>
  <path d="M-18 -5v3m0 4v3" stroke="#fc875b" stroke-width="2"/></g>`
}

// The main carriageway continues straight. The ramp shares its lane centre at x=8 m.
export function camera(left,span=300,lanes=2,vertical=13){
  const X=x=>900*(x-left)/span
  const Y=y=>62+y*vertical
  const lane=3.6
  const target=Y(lane*(lanes-1))
  const ramp=x=>target+vertical*5.4*(1-Math.cos(Math.PI*Math.min(1,Math.max(0,(x-8)/62))))/2
  function surface(items){
    const edge=target+lane*vertical/2
    const curve='M'+Array.from({length:64},(_,i)=>[X(8+i),ramp(8+i)]).join(' L')+' H'+Math.max(920,X(71))
    const asphalt='#42566a'
    const markings=Array.from({length:lanes-1},(_,i)=>
      path('M0 '+Y((i+.5)*lane)+'H900','#f2f7fa',1.6,'stroke-dasharray="14 10"')).join('')
    return '<div class="scene">'+svg(
'<rect y="'+(62-lane*vertical/2)+'" width="900" height="'+(edge-62+lane*vertical/2)+'" fill="'+asphalt+'"/>'+
      path(curve,'#233b50',lane*vertical+2,'style="stroke-linecap:butt"')+path(curve,asphalt,lane*vertical,'style="stroke-linecap:butt"')+
      path('M0 '+(62-lane*vertical/2)+'H900M0 '+edge+'H'+X(8),'#253d50',2)+
      
      path('M'+X(8)+' '+edge+'H900','#edf3f5',1.5,'stroke-dasharray="7 7"')+markings+
      path('M'+X(0)+' 29V'+(edge+5),'#eb9035',2,'stroke-dasharray="5 3"')+
      (X(0)>210&&X(0)<850?label(X(0),21,'Completion'):'')+
      '<g transform="translate('+X(54)+' '+ramp(54)+') rotate(22)"><text text-anchor="middle" y="5" style="fill:white;font-weight:bold">Exit →</text></g>'+
      items,'Motorway and diverging exit, travel from left to right',900,target+135)+'</div>'
  }
  return {X,Y,target,ramp,surface}
}
export const table=(head,rows,cls='')=>`<table class="${cls}"><thead><tr>${head.map(s=>'<th>'+s+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table>`
export const slider=(id,name,min,max,step,value,unit='')=>`<label>${name}<output id="${id}Out">${value}${unit}</output><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" data-unit="${unit}"></label>`
export function read(id){const e=$('#'+id);$('#'+id+'Out').value=e.value+e.dataset.unit;return +e.value}
export function illustration(){
 let art='<defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1" fill="#c7d7db"/></pattern></defs><rect width="460" height="310" fill="url(#grid)"/>'
 art+=path('M150 43V267','#88a7ad',1,'stroke-dasharray="4 5"')
 for(let i=-12;i<=12;i++){
  let y=157+i*8
  art+=path('M150 157 C245 157 290 '+y+' 416 '+y,i<0?blue:teal,1,'opacity=".19"')
 }
 for(const [y,c,n] of [[69,blue,'A'],[143,teal,'B'],[234,'#658497','C']]){
  art+=path('M150 157 C245 157 290 '+y+' 416 '+y,c,3)+dot(416,y,c)+label(436,y+5,n)
 }
 art+=path('M20 195 Q82 157 150 157','#16364d',3)+car(150,157,teal,1.3)
 for(let i=0;i<6;i++)art+=dot(20+124*i/6+6*(i/6)**2,157+38*(1-i/6)**2,'#16364d',4)
 return svg(art+label(78,285,'Observed')+label(150,26,'Current state')+label(294,285,'Possible futures →'),'An observed path branches into three possible futures',460,310)
}




import {smooth} from '../models.js'
export const histories=[
  ['Stay in target lane',3,[]],
  ['Stay outside',2,[]],
  ['Move towards exit',2,[9]],
  ['Leave and return',3,[4,12]]
]
export function observe(i,t,mode){
  if(t<0||t>16)throw RangeError('Outside the observation window')
  const [,initial,crossings]=histories[i]
  let y=initial, seconds=0, lane=initial, last=0,count=0
  for(const c of crossings){
    y+=(lane===3?-1:1)*smooth((t-c+2)/4)
    if(c>t)break
    if(lane===3)seconds+=c-last
    lane=5-lane
    count++
    last=c
  }
  if(lane===3)seconds+=t-last
  const snapshot={'Current lane':lane,'Speed':'20 m/s','To completion boundary':(420-20*t).toFixed(0)+' m'}
  const history={'Lane crossings':count,'Time in target lane':seconds.toFixed(1)+' s','Last crossing':count?last+' s':'None'}
  const features=mode===0?snapshot:mode===1?history:{...snapshot,...history}
  return {y,x:t*20,lane,count,seconds,features}
}

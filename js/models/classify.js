import {trees} from './trees.js'
export const names=['Lane','Speed (m/s)','Elapsed (s)','Crossings','Target time (s)']
export function predict(features,mode){
  let node=trees[mode]
  const rules=[],used=[]
  while(!node.p){
    const left=features[node.j]<=node.v
    used.push(node.j)
    rules.push(names[node.j]+(left?' ≤ ':' > ')+node.v)
    node=left?node.left:node.right
  }
  return {p:node.p,rules,used}
}


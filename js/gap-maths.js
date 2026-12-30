const eq=s=>`<math display="block">${s}</math>`
const sub=(name,index)=>`<msub><mi>${name}</mi>${index.length===1?`<mi>${index}</mi>`:`<mtext>${index}</mtext>`}</msub>`
const at='<mrow><mo>(</mo><mi>τ</mi><mo>)</mo></mrow>'
const acc='<msub><mi>χ</mi><mrow><mtext>acc</mtext><mo>,</mo><mi>j</mi></mrow></msub>'+at
const comp=sub('χ','comp')+at
const instant=sub('O','j')+at
const logistic=(lhs,num,den)=>eq(`${lhs}<mo>=</mo><mi>σ</mi><mo>(</mo><mfrac><mrow>${num}</mrow>${den}</mfrac><mo>)</mo>`)
const exp=k=>`<mi>exp</mi><mo>(</mo><mi>κ</mi>${sub('Λ',k)}<mo>)</mo>`
export const scores=`<details><summary>How is opportunity evaluated?</summary>
 <p>At each potential finish time, can the car reach a position between both bumpers with room to spare? The model allows bounded acceleration and at least three seconds for changing lanes.</p>
 ${logistic(acc,sub('L','j')+at+'<mo>−</mo>'+sub('L','crit'),sub('s','L'))}
 <p>At potential completion time τ, Lⱼ is the clear space between vehicles. L<sub>crit</sub> gives 50% acceptability and s<sub>L</sub> controls how gradually it rises.</p><math display="block"><mi>σ</mi><mo>(</mo><mi>z</mi><mo>)</mo><mo>=</mo><mfrac><mn>1</mn><mrow><mn>1</mn><mo>+</mo><mi>exp</mi><mo>(</mo><mo>−</mo><mi>z</mi><mo>)</mo></mrow></mfrac></math><p>x<sub>comp</sub> marks the boundary, x<sub>front</sub> the predicted front bumper and d₀ the distance scale for the decline in feasibility.</p>
 ${logistic(comp,sub('x','comp')+'<mo>−</mo>'+sub('x','front')+at,'<msub><mi>d</mi><mn>0</mn></msub>')}
 <p>Completion feasibility uses the same reference front position for every gap. Travel during the lane change is already included.</p>
 ${eq(instant+'<mo>=</mo>'+acc+comp)}
 <p>Only reachable times contribute. A potential opportunity still needs a feasible path.</p></details>`
export const targetMath=`<details><summary>How are target-gap probabilities obtained?</summary>
 ${eq(`${sub('A','j')}<mo>=</mo><mfrac><mn>1</mn>${sub('T','ref')}</mfrac><munder><mo>∑</mo><mrow><mi>τ</mi><mo>∈</mo>${sub('I','j')}</mrow></munder>${instant}<mi>Δ</mi><mi>τ</mi>`)}
 <p>Within the reachable window Iⱼ, weight each sample by its duration Δτ relative to the reference duration T<sub>ref</sub> of one second.</p>
 ${eq(`${sub('Λ','j')}<mo>=</mo><mi>ln</mi><mo>(</mo><mi>ε</mi><mo>+</mo>${sub('A','j')}<mo>)</mo>`)}
 <p>The small constant ε stabilises the logarithm. The softmax normalises (ε + Aⱼ)<sup>κ</sup>, where κ controls sensitivity to opportunity.</p>
 ${eq(`<mi>P</mi><mo>(</mo><mi>j</mi><mo>)</mo><mo>=</mo><mfrac><mrow>${exp('j')}</mrow><mrow><munder><mo>∑</mo><mrow><mi>k</mi><mo>∈</mo><mi>J</mi></mrow></munder>${exp('k')}</mrow></mfrac>`)}
 <p>Normalise only across gaps with positive exposure. If none qualify, there is no target prediction.</p></details>`

// MathML for the discrete example. The model supplies all numerical values.
// A single identifier with explicit mathematical italic glyphs.
export const identifier=s=>`<mi aria-label="${s}">${s==='EU'?'𝐸𝑈':'𝐶𝑃𝑉'}</mi>`
const math=body=>`<math display="block">${body}</math>`
const sub=x=>`<msub><mi>${x}</mi><mi>i</mi></msub>`
const sum='<munder><mo>∑</mo><mi>i</mi></munder>'
const group=(name,body)=>`<div><strong>${name}</strong>${body}</div>`
const omega=sign=>`<msup><mi>ω</mi><mo>${sign}</mo></msup>`
function weighting(sign,k){
 const power=`<msup><mi>p</mi><mi>${k}</mi></msup>`
 return math(`${omega(sign)}<mo stretchy="false">(</mo><mi>p</mi><mo stretchy="false">)</mo><mo>=</mo>
 <mfrac>${power}<msup><mrow><mo>[</mo>${power}<mo>+</mo>
 <msup><mrow><mo stretchy="false">(</mo><mn>1</mn><mo>−</mo><mi>p</mi><mo stretchy="false">)</mo></mrow><mi>${k}</mi></msup>
 <mo>]</mo></mrow><mrow><mn>1</mn><mo>/</mo><mi>${k}</mi></mrow></msup></mfrac>`)
}
function increment(){
 const P=t=>`<msub><mi>P</mi><mtext>${t}</mtext></msub>`
 const weighted=t=>`<mi>ω</mi><mo stretchy="false">(</mo>${P(t)}<mo stretchy="false">)</mo>`
 return math(`${P('after')}<mo>=</mo>${P('before')}<mo>+</mo>${sub('p')}`)+
 math(`${sub('π')}<mo>=</mo>${weighted('after')}<mo>−</mo>${weighted('before')}`)
}
function aggregate(symbol){
 const score=c=>`<msub>${identifier(symbol)}<mtext>${c}</mtext></msub><mo stretchy="false">(</mo><mi>a</mi><mo stretchy="false">)</mo>`
 return group('Balancing safety and efficiency',math(`${score('total')}<mo>=</mo><mo stretchy="false">(</mo><mn>1</mn><mo>−</mo><mi>θ</mi><mo stretchy="false">)</mo>${score('eff')}<mo>+</mo><mi>θ</mi>${score('saf')}`)+
 math(`<msup><mi>a</mi><mo>∗</mo></msup><mo>=</mo><munder><mo>arg max</mo><mrow><mi>a</mi><mo>∈</mo><mo>{</mo><mtext>Follow, Overtake</mtext><mo>}</mo></mrow></munder>${score('total')}`)+
 `<p>${symbol==='EU'?'The benchmark fixes the safety weight at <math><mi>θ</mi></math> = 0.4.':'At <math><mi>θ</mi></math> = 0 only efficiency counts. At <math><mi>θ</mi></math> = 1 only safety counts.'} The model selects the manoeuvre with the higher overall valuation.</p>`)
}
export function formulation(cpt){
 const index=x=>cpt?`<mi>${x}</mi>`:sub(x)
 const normal=math(`${index('z')}<mo>=</mo><mfrac><mrow>${index('x')}<mo>−</mo><mi>r</mi></mrow><mi>s</mi></mfrac><mo>,</mo><mi>s</mi><mo>></mo><mn>0</mn>`)
 if(!cpt)return group('Linear expected utility',normal+math(`${identifier('EU')}<mo>=</mo>${sum}${sub('p')}${sub('z')}`)+
 '<p>With linear utility, each normalised outcome is weighted by its objective probability.</p>')+aggregate('EU')+
 '<p>The CPT model reduces to this benchmark when <math><mi>α</mi><mo>=</mo><mi>β</mi><mo>=</mo><mi>λ</mi><mo>=</mo><mi>γ</mi><mo>=</mo><mi>δ</mi><mo>=</mo><mn>1</mn></math>, provided that the same reference points, normalisation scales and criterion weights are used.</p>'
 return group('Reference-dependent value',normal+math(`<mi>φ</mi><mo stretchy="false">(</mo><mi>z</mi><mo stretchy="false">)</mo><mo>=</mo>
 <mrow><mo stretchy="true">{</mo><mtable>
 <mtr><mtd><msup><mi>z</mi><mi>α</mi></msup></mtd><mtd><mi>z</mi><mo>≥</mo><mn>0</mn></mtd></mtr>
 <mtr><mtd><mo>−</mo><mi>λ</mi><msup><mrow><mo stretchy="false">(</mo><mo>−</mo><mi>z</mi><mo stretchy="false">)</mo></mrow><mi>β</mi></msup></mtd><mtd><mi>z</mi><mo>&lt;</mo><mn>0</mn></mtd></mtr>
 </mtable></mrow>`)+
 '<p>Each outcome <math><mi>x</mi></math> is measured against reference <math><mi>r</mi></math> and normalised by scale <math><mi>s</mi></math>. Sensitivity to gains and losses depends on <math><mi>α</mi></math> and <math><mi>β</mi></math> respectively, while <math><mi>λ</mi></math> controls the impact of losses.</p>')+
 group('Probability weighting',weighting('+','γ')+weighting('−','δ')+
 '<p>For 0 ≤ <math><mi>p</mi></math> ≤ 1, <math><mi>γ</mi></math> governs how cumulative probabilities are weighted for gains and <math><mi>δ</mi></math> for losses.</p>')+
 group('Cumulative decision weights','<p>CPT ranks outcomes. Each decision weight measures how much the weighted cumulative probability changes when an outcome is added.</p>'+increment()+
 '<p>For gains, start from the best outcome using <math><msup><mi>ω</mi><mo>+</mo></msup></math>. For losses, start from the worst using <math><msup><mi>ω</mi><mo>−</mo></msup></math>. <math><msub><mi>P</mi><mtext>before</mtext></msub></math> counts only probabilities already accumulated on the same side of the reference. Add the current probability <math><msub><mi>p</mi><mi>i</mi></msub></math> to obtain <math><msub><mi>P</mi><mtext>after</mtext></msub></math>.</p>'+
 math(`${identifier('CPV')}<mo>=</mo>${sum}${sub('π')}<mi>φ</mi><mo stretchy="false">(</mo>${sub('z')}<mo stretchy="false">)</mo>`)+
 '<p>Each outcome contributes its perceived value multiplied by its decision weight.</p>')+aggregate('CPV')
}

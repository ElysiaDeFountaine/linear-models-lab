import {mean,fmt,fTail} from './math.js'
import {$,range,bind,table,eq,svg,txt,line} from './ui.js'

// Balanced, fixed-effect 2 × 2 design. Consecutive groups are A1B1, A1B2, A2B1, A2B2.
export function anova(values,r){
 const y=Array.from(values).flat(2)
 if(!Number.isSafeInteger(r)||r<1||y.length!==4*r||!y.every(Number.isFinite))
  throw new RangeError('四格都需要相同的正整数个有限观测值')
 const cells=Array.from({length:4},(_,i)=>y.slice(i*r,(i+1)*r))
 // Subtract an origin before forming contrasts. Compute pure error locally.
 const center=v=>v[0]+mean(v.map(x=>x-v[0]))
 const means=cells.map(center)
 const [a,b,c,d]=means.map(x=>x-means[0])
 const rows=[(a+b)/2,(c+d)/2].map(x=>x+means[0])
 const cols=[(a+c)/2,(b+d)/2].map(x=>x+means[0])
 const grand=center(means)
 const slopes=[b-a,d-c],diff=slopes[1]-slopes[0]
 const SSA=r*((c-a+d-b)/2)**2
 const SSB=r*((b-a+d-c)/2)**2
 const SSAB=r*diff**2/4
 const SSE=cells.reduce((s,cell,i)=>s+cell.reduce((t,x)=>t+(x-means[i])**2,0),0)
 const TSS=y.reduce((s,x)=>s+(x-grand)**2,0)
 if(![SSA,SSB,SSAB,SSE,TSS].every(Number.isFinite))throw new RangeError('请缩放观测后再计算')
 const dfE=4*(r-1),dfT=4*r-1,MSE=dfE?SSE/dfE:null
 const F=[SSA,SSB,SSAB].map(ss=>MSE>0&&Number.isFinite(ss/MSE)?ss/MSE:null)
 const p=F.map(f=>f==null?null:fTail(f,1,dfE))
 return {r,cells,means,rows,cols,grand,slopes,diff,SSA,SSB,SSAB,SSE,TSS,dfE,dfT,MSE,F,p,
  df:[1,1,1,dfE,dfT],FA:F[0],FB:F[1],FAB:F[2],pA:p[0],pB:p[1],pAB:p[2]}
}

// The four cell means change in a checkerboard pattern, keeping margins fixed.
// For r > 1 the equally spaced deviations have sum 0 and sample variance 2.
export function designD(r=2,g=1,zero=false){
 const offsets=Array.from({length:r},(_,k)=>zero?0:(k-(r-1)/2)*Math.sqrt(24/(r*(r+1))))
 return [1+g,5-g,5-g,9+g].flatMap(m=>offsets.map(x=>m+x))
}

const labels=['A₁B₁','A₁B₂','A₂B₁','A₂B₂']
const show=x=>fmt(x)
const signed=x=>(x>1e-10?'+':'')+fmt(x)
const pv=x=>x==null?'—':x<.0001?'&lt; 0.0001':fmt(x,4)
function plot(q){
 const xs=[84,268],y=v=>211-(v+2)*12.6
 let s=''
 for(let t=-2;t<=12;t+=2){
  s+=line(40,y(t),310,y(t),t?'#e4eaf0':'#9aabc1',1)+txt(23,y(t)+4,t)
 }
 s+=txt(36,16,'格均值')+txt(xs[0],232,'B₁')+txt(xs[1],232,'B₂')
 const hues=['#195abe','#b7540e']
 for(let i=0;i<2;i++){
  const m=q.means.slice(2*i,2*i+2)
  s+=line(xs[0],y(m[0]),xs[1],y(m[1]),hues[i],2.7,i?'stroke-dasharray="8 4"':'')
  m.forEach((v,j)=>{
   const x=xs[j],h=y(v),other=q.means[2*(1-i)+j]
   const shift=Math.abs(v-other)<1e-8?(i?10:-10):(v>other?-8:8)
   s+=i?'<rect x="'+(x-4)+'" y="'+(h-4)+'" width="8" height="8" fill="'+hues[i]+'"/>'
        :'<circle cx="'+x+'" cy="'+h+'" r="6" stroke="'+hues[i]+'" stroke-width="2.2" fill="white"/>'
   s+=txt(x+(j?26:-26),h+shift+4,fmt(v),'class="d-value d-row'+i+'"')
  })
 }
 return svg(336,245,s,'横轴 B 的两个水平，纵轴格均值。A₁ 的变化为 '+fmt(q.slopes[0])+'，A₂ 的变化为 '+fmt(q.slopes[1])+'。')
}
function grids(q){
 const [a,b,c,d]=q.means.map(show)
 return table(['均值','B₁','B₂','行均值'],[
  ['A₁',a,b,fmt(q.rows[0])],['A₂',c,d,fmt(q.rows[1])],
  ['列均值',...q.cols.map(show),fmt(q.grand)]])
}
function readPlot(q){
 const {diff,slopes:[u,v]}=q
 const why=Math.abs(diff)<1e-9?'两条线平行，样本格均值满足可加关系。':
  u*v<0?'两条线的斜率异号，B 在两行中的变化方向相反。':'两条线不平行，B 的变化幅度依赖于 A。'
 return '<strong>差的差　'+fmt(v)+' − ('+fmt(u)+') = '+fmt(diff)+'</strong><br>'+why+
  ' 要判断总体交互是否显著，还需结合格内波动和重复次数。'
}
function inference(q){
 if(!q.dfE)return '每格只有一次观测。四个格均值用完四个自由方向，无法独立估计噪声，三个 F 检验都暂停。若事先假定可加，可用剩余的一个方向估计误差，同时放弃对一般交互的检验。'
 if(!q.MSE)return '格内观测完全一致。误差虽有自由度，但均方为零，不能用它作分母。三个 F 检验均暂停。'
 const margin='A 的行均值差异'+(q.pA<.05?'显著':'未达显著')+'，B 的列均值差异'+(q.pB<.05?'显著':'未达显著')+'。'
 const prompt=q.r===2&&Math.abs(q.diff-4)<1e-9?' 试把 r 从 2 调到 3，看相同的差异能否提供更强的证据。':''
 return '按单项 5% 水平，'+
  (q.pAB<.05?'拒绝无交互假设，应逐行解释 B 的变化。':'未拒绝无交互假设，尚不能证明模型可加。')+
  margin+'三次检验未做多重性校正。'+prompt
}
const heads=['来源','自由度','平方和','均方','F','p']
function fillTable(q,practice,items){
 const blank=(v,i,j)=>{
  const name=['A','B','交互','误差','总和'][i]+'的'+heads[j]
  const idx=items.push({v,name})-1
  return '<input type="number" step="any" inputmode="decimal" placeholder="?" data-dcell="'+idx+
   '" aria-label="'+name+'" autocomplete="off"><span class="d-result"></span>'
 }
 const rows=['A','B','交互','误差','总和'].map((name,i)=>{
  const ss=[q.SSA,q.SSB,q.SSAB,q.SSE,q.TSS][i]
  const ms=i<3?ss:i===3?q.MSE:null
  return [name,q.df[i],ss,ms,q.F[i],q.p[i]].map((x,j)=>{
   if(!j)return x
   if(practice&&x!=null&&((i===2&&[2,3,4].includes(j))||(i===3&&j===1)))return blank(x,i,j)
   return j===5?pv(x):fmt(x)
  })
 })
 return table(heads,rows)
}
export const D={
 id:'D',label:'方差分析',ref:'12.5 · 12.6',title:'两线不平行，交互就显著吗？',
 tags:'ANOVA 双因素 均衡设计 交互作用 误差平方和 填表 简单效应',
 guess:['保持四个格均值不变，每格只留一次观测，还能检验交互吗？',['能','不能'],1,'把重复数调到 1，观察误差行的自由度与三个 F 值。'],
 steps:[
  ['为什么看两行的变化之差？','把 A 和 B 分别放在行和列，记 mᵢⱼ 为第 i 行、第 j 列的样本均值。可加模型里，B 从第一列变到第二列的影响不随 A 改变。因此先算每行的列差，再将这两个差相减。'+
   eq('Δ = (m₂₂ − m₂₁) − (m₁₂ − m₁₁)')+
   '把每格减去行均值、列均值，再补回一次总均值 m，得到交互偏差 Gᵢⱼ。这四个偏差的行和、列和都为零，故依次为 Δ/4、−Δ/4、−Δ/4、Δ/4。样本 Δ 可计算，不代表总体差异已获统计支持。'],
  ['四种波动为什么能分别平方？','先拆一个观测与总均值的差。点号表示沿该方向取平均。'+
   eq('yᵢⱼₖ − m = (mᵢ· − m) + (m·ⱼ − m) + Gᵢⱼ + (yᵢⱼₖ − mᵢⱼ)')+
   '格内残差逐格和为零，交互偏差逐行逐列和为零，边际偏差各自和为零。每格重复次数相同，展开求和时所有交叉项都消失。每行、列各有 2r 个观测，每格有 r 个。'+
   eq('SS<sub>A</sub> = 2r Σᵢ(mᵢ· − m)²　　SS<sub>B</sub> = 2r Σⱼ(m·ⱼ − m)²')+
   eq('SS<sub>AB</sub> = r Σᵢⱼ Gᵢⱼ² = rΔ²/4　　SSE = Σᵢⱼₖ(yᵢⱼₖ − mᵢⱼ)²')+
   '四项之和为修正总平方和。各格样本量不等时，不能沿用这种等权正交分解。应先写要比较的均值，再指定相应的嵌套模型。'],
  ['为什么三项检验都除以格内均方？','假设两因素固定，模型保留交互，误差独立服从 N(0, σ²)，σ² > 0。行差、列差、差的差各占一个方向。每格为估计均值耗去一个方向，余下 r − 1 个方向只含误差。'+
   eq('4r − 1 = 1 + 1 + 1 + 4(r − 1)')+
   '每个效应方向都与格内残差正交。对应零假设成立时，把该项平方和与误差平方和分别除以 σ²，得到独立中心卡方变量。各除自由度再取比值，右尾越小，反对该项零假设的证据越强。'+
   eq('F = (SS / 1) / [SSE / (4r − 4)]　∼　F(1, 4r − 4)')+
   '需要 r > 1 且观测误差均方为正。A、B 检验等权边际均值是否相同。交互显著时要进一步解释不同条件下的简单效应，边际均值可能掩盖方向变化。'],
  ['怎样只改变交互，保留边际均值？','自拟数据的四格均值如下，g 控制交互方向和大小。每行与每列都同时加、减 g，边际均值维持 3 和 7。'+
   eq('第一行　1 + g，5 − g　　第二行　5 − g，9 + g')+
   '每格按下式加一组对称偏移。r > 1 时，样本方差恒为 2。勾选格内无波动时偏移全为零。'+
   eq('偏移ₖ = [k − (r + 1)/2] √[24 / (r(r + 1))]，k = 1,…,r')+
   '这是为分离效应而构造的数据，展示模型假设下的计算。重复数变化时会重新生成整组观测。']
 ],
 quiz:['两行的列差分别为 1 和 5，每格 3 次。交互平方和是多少？',['4','12','48'],1,'Δ = 5 − 1 = 4，所以交互平方和为 3 × 4² / 4 = 12。'],
 mount(root){
  root.innerHTML='<div class="stage"><aside class="controls d-controls"><h2>改变条件</h2>'+
   '<div class="d-preset"><button id="d-none">无交互</button><button id="d-with">有交互</button></div>'+
   range('d-g','交互强度 g',-3,3,.25,1)+range('d-r','每格重复数 r',1,12,1,2)+
   '<label class="tick"><input type="checkbox" id="d-zero">令格内波动为零</label>'+
   '<p class="muted" id="d-info"></p></aside>'+
   '<div class="viz"><div class="bar"><h2>从 B₁ 到 B₂</h2><span class="legend"><i>●</i> A₁ 实线　<em>■</em> A₂ 虚线</span></div>'+
   '<div class="d-between"><figure id="d-plot"></figure><div><h3>四个格均值</h3><div id="d-grid"></div><p class="d-change" id="d-change"></p></div></div>'+
   '<p class="note" id="d-read"></p><details><summary>查看逐格观测</summary><div id="d-data"></div></details></div></div>'+
   '<section class="panel d-panel"><div class="bar"><h2>双因素方差分析表</h2><button id="d-hide" aria-pressed="false">隐藏部分格子，练习填表</button></div>'+
   '<p class="muted">固定效应，保留交互。假定误差独立、正态、同方差。总和已扣除总均值。</p>'+
   '<form id="d-form" novalidate><div id="d-table"></div>'+
   '<div id="d-actions" hidden><button>核对填写</button><span>误差可在 ±0.001 内。改变条件将清空填写。</span>'+
   '<p id="d-feedback" role="status"></p></div></form>'+
   '<div class="identity" id="d-total"></div><p class="note" id="d-infer" aria-live="polite"></p></section>'
  let g=1,r=2,zero=false,practice=false,items=[]
  function draw(){
   const q=anova(designD(r,g,zero),r)
   $('#d-none').setAttribute('aria-pressed',g===0)
   $('#d-with').setAttribute('aria-pressed',g!==0)
   $('#d-zero').disabled=r===1
   $('#d-info').textContent='共 '+4*r+' 个观测。'+(r===1?'每格只有一个值。':zero?'每格重复相同数值。':'每格样本方差固定为 2。')+'改变 g，行均值和列均值保持不变。'
   $('#d-plot').innerHTML=plot(q)
   $('#d-grid').innerHTML=grids(q)
   $('#d-change').innerHTML='A₁ 列差　<b>'+signed(q.slopes[0])+'</b>　 A₂ 列差　<b>'+signed(q.slopes[1])+'</b>'
   $('#d-read').innerHTML=readPlot(q)
   $('#d-data').innerHTML=table(['单元格','观测值（显示至三位小数）'],q.cells.map((v,i)=>[labels[i],v.map(show).join('，')]))
   const toggle=$('#d-hide')
   toggle.setAttribute('aria-pressed',practice)
   toggle.textContent=practice?'显示完整表格':'隐藏部分格子，练习填表'
   items=[]
   $('#d-table').innerHTML=fillTable(q,practice,items)
   $('#d-actions').hidden=!practice
   $('#d-feedback').textContent=''
   $('#d-total').hidden=practice
   $('#d-total').textContent=practice?'':'平方和　'+[q.SSA,q.SSB,q.SSAB,q.SSE].map(show).join(' + ')+' = '+fmt(q.TSS)
   $('#d-infer').textContent=inference(q)
  }
  bind('d-g',v=>{g=v;draw()})
  bind('d-r',v=>{r=v;draw()})
  const preset=v=>{g=v;$('#d-g').value=$('#d-gN').value=g;draw()}
  $('#d-none').onclick=()=>preset(0)
  $('#d-with').onclick=()=>preset(1)
  $('#d-zero').onchange=e=>{zero=e.target.checked;draw()}
  $('#d-hide').onclick=()=>{practice=!practice;draw();if(practice)$('[data-dcell]').focus({preventScroll:true})}
  $('#d-form').oninput=e=>{
   e.target.removeAttribute('aria-invalid')
   e.target.nextElementSibling.textContent=''
   $('#d-feedback').textContent=''
  }
  $('#d-form').onsubmit=e=>{
   e.preventDefault()
   let correct=0
   for(const el of root.querySelectorAll('[data-dcell]')){
    const {v}=items[+el.dataset.dcell]
    const ok=Math.abs(el.valueAsNumber-v)<=.001000001
    el.setAttribute('aria-invalid',!ok)
    el.nextElementSibling.textContent=ok?'✓':'×'
    correct+=Number(ok)
   }
   $('#d-feedback').textContent='答对 '+correct+' / '+items.length+' 格。'+
    (correct===items.length?'平方和、自由度和均方都对上了。':'先从总平方和扣除两个主效应和格内误差。交互只占一个方向，每格估计一个均值。')
  }
  draw()
 }
}

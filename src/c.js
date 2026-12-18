import {fmt,mean,dot} from './math.js'
import {$,range,bind,eq,line,txt,svg,metric,table} from './ui.js'
const n=20
const x=Array.from({length:n},(_,i)=>(2*i-19)/19)
const q=x.map(t=>t*t)
const normalize=a=>a.map(t=>t/Math.sqrt(dot(a,a)))
const p=normalize(x),z=normalize(q.map(t=>t-mean(q))),s=normalize(q.map(t=>1+4*t)).map(t=>t*Math.sqrt(n))
export function generator(seed,mode){
 let state=seed
 const u=()=>{state=48271*state%2147483647;return state/2147483647}
 const normal=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u())
 return ()=>x.map((_,i)=>mode==='exp'?-1-Math.log(u()):normal()*(mode==='het'?s[i]:1))
}
export const critical=a=>17/2*(a**(-2/17)-1)
export function statistic(e){
 const m=mean(e),b=dot(p,e),c=dot(z,e)
 const diff=b*b+c*c
 let total=0,loss=0
 for(let i=0;i<n;i++){const t=e[i]-m;total+=t*t;loss+=(t-b*p[i]-c*z[i])**2}
 return {total,diff,loss,F:loss<=1e-24*total?null:8.5*diff/loss}
}
const pct=t=>(t*100).toFixed(2)+'%'
const specs={
 norm:['球形正态','各行独立服从 N(0,1)，误差协方差为 I。'],
 exp:['同方差非正态','独立生成均值为 1 的指数随机数，再各减去 1。均值 0、方差 1，分布右偏。'],
 het:['异方差正态','各行独立正态，标准差与 1 + 4x² 成比例，归一至平均方差为 1。两端波动最大。']
}
function hist(bins,m,cut){
 const ymax=Math.max(1.05,4*Math.max(...bins)/m+.04)
 const X=t=>48+t*80,Y=t=>258-t*218/ymax
 let g=''
 for(let i=0;i<=4;i++)g+=line(X(0),Y(i/4),X(8),Y(i/4),'#dee6ec',1)+txt(23,Y(i/4)+4,i/4)
 for(let j=0;j<8;j++)g+=txt(X(j),281,j)
 g+=txt(X(8),281,'8')+txt(680,299,'F')+txt(53,27,'密度')
 bins.forEach((v,i)=>{
  const t=v*4/m
  g+='<rect x="'+(X(i/4)+1)+'" y="'+Y(t)+'" width="18" height="'+218*t/ymax+'" fill="'+(i/4>=cut?'#cc7139':'#82b1e1')+'"><title>['+i/4+', '+(i+1)/4+') · '+v+' 次</title></rect>'
 })
 const path=Array.from({length:321},(_,i)=>X(i/40)+','+Y((1+i/340)**(-9.5))).join(' ')
 g+='<polyline points="'+path+'" fill="none" stroke="#163d70" stroke-width="3"/>'
 g+=line(X(cut),33,X(cut),258,'#a74714',2.3,'stroke-dasharray="7 4"')+txt(X(cut),22,'临界值 '+fmt(cut),'style="fill:#9d4217;font-weight:bold"')
 return svg(720,305,g,'F 统计量概率密度直方图，深色实线为球形正态理论密度，竖虚线为拒绝界限')
}
export const C={
 id:'C',label:'正态与推断',ref:'6.1 · 7.4',title:'正态性在哪一步起作用？',tags:'F检验 异方差 模拟',
 guess:['把误差换成偏态分布，两个残差平方和的差还等于新增投影长度的平方吗？',['仍相等','不再相等'],0,'这个等式只用到了空间嵌套。看图下第一轮的平方和分解。'],
 steps:[
 ['先把误差分布拿掉','取 20 个固定等距点 xᵢ = (2i − 21)/19，i 从 1 到 20。原假设下均值为 0。比较只有截距的模型和增加 x、x² 的模型，检验这两个新增系数同时为 0。常数、一次和中心化二次方向正交，后两列分别归一化得 p、q。'+eq('SSE₀ − SSE₁ = (pᵀy)² + (qᵀy)² = ‖(P₁ − P₀)y‖²')+'嵌套使 P₁P₀ = P₀P₁ = P₀，投影差对称幂等且与 I − P₁ 的乘积为零。两个空间的维数为 2 与 17。'],
 ['正态和球形各用了什么？','在原假设下，两个投影都消去真实均值。球形协方差保证每个正交坐标方差相同、彼此不相关。联合正态再给出独立性，所以平方和除以共同方差后是独立中心卡方。'+eq('F = [(SSE₀ − SSE₁) / 2] / (SSE₁ / 17)  ∼  F(2,17)')+'若只剩同方差独立，两个投影不相关也无法普遍推出独立。若仍为正态但异方差，原空间的正交也未必使投影不相关。这是充分条件，非正态不意味着每个模型的 F 分布必然改变。'],
 ['怎样判断偏差来自蒙特卡洛波动？','球形正态下右尾为 (1 + 2f/17)⁻⁸·⁵，令它等于 α 可解理论临界值。每次拒绝是一次伯努利试验，独立重复 M 次后拒绝率的估计标准误如下。'+eq('SE<sub>MC</sub> ≈ √[ p̂(1 − p̂) / M ]')+'将重复数扩大四倍通常使模拟误差减半。非正态或异方差结果只是这个固定设计、指定生成机制下的数值证据。']
 ],
 quiz:['保持正态，改成各行已知不同方差，怎样重新构造精确检验？',['只把分母改成 n','两个模型都先白化再比较','仅中心化 y'],1,'对 y 和两个设计同时左乘同一逆平方根矩阵，嵌套性保留，误差协方差变为单位阵。'],
 mount(root){
  root.innerHTML='<div class="stage"><aside class="controls"><h2>模拟设置</h2><label class="c-mode">误差分布<select id="noise">'+Object.entries(specs).map(([k,v])=>'<option value="'+k+'">'+v[0]+'</option>').join('')+'</select></label><p id="law"></p><div class="field"><label for="seed">随机种子</label><input type="number" id="seed" min="1" max="999999" step="1" value="37"></div>'+range('reps','重复次数',1000,100000,1000,10000)+range('alpha','显著性水平 α',.01,.1,.01,.05)+'<button id="run">重新模拟</button></aside><div class="viz"><div class="bar"><h2>原假设下的 F 分布</h2><span id="done" role="status"></span></div><p class="muted">固定设计 n = 20　·　检验一次项和二次项同时为零</p><div class="metrics" id="rates"></div><div class="scroll c-chart" id="hist"></div><p class="muted" id="caption"></p><div class="note" id="first"></div></div></div><section class="panel"><h2>三种误差并排看</h2><p class="muted">保持相同的设计、种子、次数及显著性水平。上方切换分布即可查看相应直方图。</p><div id="compareC"></div></section>'
  let timer
  function run(){
   clearTimeout(timer)
   const seed=Math.min(999999,Math.max(1,Math.floor(+$('#seed').value||1)))
   $('#seed').value=seed
   const m=+$('#reps').value,alpha=+$('#alpha').value,cut=critical(alpha),mode=$('#noise').value
   const all=Object.keys(specs).map(k=>({k,gen:generator(seed,k),bins:Array(32).fill(0),tail:0,hits:0}))
   const main=all.find(g=>g.k===mode)
   $('#law').textContent=specs[mode][1]
   $('#compareC').textContent='计算中…'
   let count=0
   function step(){
    const stop=Math.min(count+900,m)
    for(;count<stop;count++){
     for(const g of all){
      const stat=statistic(g.gen()),f=stat.F
      if(count===0)g.first=stat
      if(f==null){$('#done').textContent='本轮方差为零，请更换种子';return}
      if(f>cut)g.hits++
      if(f>=8)g.tail++;else g.bins[Math.floor(f*4)]++
     }
    }
    const rate=main.hits/count,mc=Math.sqrt(rate*(1-rate)/count),t=main.first
    $('#done').textContent=count===m?'已完成 '+m+' 次':count+' / '+m
    $('#rates').innerHTML=metric('拒绝率',pct(rate))+metric('名义水平',pct(alpha))+metric('模拟标准误',pct(mc))
    $('#hist').innerHTML=hist(main.bins,count,cut)
    $('#caption').textContent='实线是 F(2, 17) 理论密度，竖虚线以右拒绝。橙色表示完全落入拒绝域的区间。图外 F ≥ 8 有 '+main.tail+' 次，仍计入统计。'
    $('#first').textContent='第 1 次　受限 SSE '+fmt(t.total)+' ≈ 新增 '+fmt(t.diff)+' + 完整 SSE '+fmt(t.loss)+'，F = '+fmt(t.F)+'。平方和分解依然成立。'
    if(count<m){timer=setTimeout(step,0);return}
    $('#compareC').innerHTML=table(['生成机制','拒绝次数','拒绝率','与 α 的差（百分点）','模拟标准误'],all.map(g=>{const r=g.hits/m;return [specs[g.k][0],g.hits,pct(r),fmt(100*(r-alpha),2),pct(Math.sqrt(r*(1-r)/m))]}))+'<p class="muted">有限次模拟不能证明分布定理。更改种子比较结果的波动。</p>'
   }
   step()
  }
  bind('reps',run);bind('alpha',run);$('#seed').onchange=$('#run').onclick=$('#noise').onchange=run
  run();return ()=>clearTimeout(timer)
 }
}

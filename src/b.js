import {control,fmt} from './math.js'
import {$,range,bind,table,metric,eq,line,txt,svg} from './ui.js'
function scatter(x,y,b0,b1,kind,z,active){
 const full=kind===2
 const xm=Math.max(2,Math.ceil(Math.max(...x.map(Math.abs)))),ym=Math.max(3,Math.ceil(Math.max(...y.map(Math.abs),...x.map((t,i)=>b1===null?0:Math.abs((full?b0[0]+b0[2]*z[i]:b0)+b1*t)))))
 const X=t=>131+t*99/xm,Y=t=>109-t*83/ym
 let s=''
 for(const t of [-1,-.5,0,.5,1]){
  s+=line(X(t*xm),18,X(t*xm),200,t?'#e4eaf0':'#98a9bf',1)
  s+=line(26,Y(t*ym),250,Y(t*ym),t?'#e4eaf0':'#98a9bf',1)
  if(Math.abs(t)!==.5)s+=txt(X(t*xm),216,fmt(t*xm))+txt(14,Y(t*ym)+4,fmt(t*ym))
 }
 s+=txt(251,215,kind===1?'x⊥':'x')+txt(14,12,kind===1?'y⊥':'y')
 const hue=t=>t===1?'#c35a12':'#2263c9'
 if(b1!==null){
  for(const sign of full?[-1,1]:[0]){
   const base=full?b0[0]+b0[2]*sign:b0
   let lo=-xm,hi=xm
   if(Math.abs(b1)>1e-9){const m=(-ym-base)/b1,n=(ym-base)/b1;lo=Math.max(lo,Math.min(m,n));hi=Math.min(hi,Math.max(m,n))}
   if(hi>=lo&&Math.abs(base+b1*lo)<=ym+1e-6)s+=line(X(lo),Y(base+lo*b1),X(hi),Y(base+hi*b1),full?hue(sign):'#1b4278',2.3,sign>0?'stroke-dasharray="6 3"':'')
  }
 }
 s+=x.map((a,i)=>{
  const xx=X(a),yy=Y(y[i]),col=hue(z[i])
  let e=b1===null?'':line(xx,yy,xx,Y((full?b0[0]+b0[2]*z[i]:b0)+a*b1),col,1.7,'stroke-dasharray="3 3"')
  if(i===active)e+='<circle cx="'+xx+'" cy="'+yy+'" r="10" stroke="'+col+'" stroke-width="2" fill="none"/>'
  const shape=z[i]<0?'<circle r="5" />':'<rect x="-4.5" y="-4.5" width="9" height="9" rx="1"/>'
  return e+'<g data-point="'+i+'" transform="translate('+xx+' '+yy+')" stroke="white" fill="'+col+'"><circle r="11" fill="transparent" stroke="none"/>'+shape+'</g>'
 }).join('')
 return svg(267,228,s,'四个观测的'+['原始回归','双侧残差回归','控制后分组拟合'][kind])
}
export const B={
 id:'B',label:'控制变量',ref:'7.1 · 7.2 · 7.6',title:'控制了 z，斜率为什么变了？',
 guess:['如果 x 与 z 正交，删去 z 会改变 x 的斜率吗？',['会改变','不会改变'],1,'把关联 a 调到零，看短模型与完整模型的斜率差。'],
 steps:[
 ['如何消掉控制变量？','记 W = [1, z]，M = I − P<sub>W</sub>。先固定 x 的斜率 b，此时控制项最适合解释 y − bx 在 W 上的投影。留下的平方损失只有一项。'+eq('min<sub>b</sub> ‖My − b Mx‖² 　⇒　 b̂ = ⟨Mx, My⟩ / ‖Mx‖²')+'仅将 x 残差化也有同一斜率，因为 Mx 与控制空间正交。两侧都处理才能同时保留完整残差。若 Mx 为零，这个比值没有定义。'],
 ['为什么第二步的标准误偏小？','固定满秩设计，条件误差协方差为 σ²I。残差化后的噪声协方差是 σ²M，控制均值和 z 已经消耗两个维度。第二步过原点软件默认只扣一列。'+eq('SE(b̂) = √[ SSE / ((n − rank[W, x]) · ‖Mx‖²) ]')+'默认数据 SSE = 4，‖Mx‖² = 4。用完整自由度 1 得到 1，误用 3 则只有 0.577。'],
 ['Cochran 分解需要因果假设吗？','把长模型的拟合加残差写回短回归正规方程。含截距时令 xᶜ 为中心化的 x，完整残差垂直于它，常数也消失。'+eq('b短 − b长 = γ̂ · ⟨xᶜ, z⟩ / ‖xᶜ‖²')+'这是同一批观测上的恒等式。要讨论目标参数的条件偏差还要假定长模型正确且误差条件均值为零。要作因果解释，还须排除未控制的混杂、逆向因果和不恰当的控制。']
 ],
 quiz:['若 a = −1，c = 2，其他设定不变，短模型的斜率是多少？',['1','2','3'],0,'辅助斜率为 −1/2，短斜率等于 2 + 2 × (−1/2) = 1。'],
 mount(root){
  root.innerHTML='<div class="stage"><aside class="controls"><h2>改变条件</h2>'+range('assoc','关联强度 a',-2,2,.1,1)+range('effect','遗漏项系数 c',-3,3,.1,1)+'<label class="tick"><input type="checkbox" id="collinear">令 x 与 z 完全共线</label><p class="muted" id="recipe"></p></aside><div class="viz" id="compare"></div></div><section class="panel" id="detail"></section>'
  let a=1,c=1,lock=false,i=0
  function draw(){
   const q=control(a,c,lock),{x,y,z,short:m,full:f,aux,rx,ry,ok,partial:t}=q,b=m.beta[1]
   const nums=[b,t?.beta[0]??null,ok?f.beta[1]:null]
   $('#recipe').innerHTML=(lock?'x = z':'x = az + u')+'　<br>y = 2 + 2x + cz + v　<br><br>z = (−1, −1, 1, 1)　<br>u = (−1, 1, −1, 1)　<br>v = (1, −1, −1, 1)'
   $('#compare').innerHTML='<div class="bar"><h2>同一组观测，三种回归</h2><span class="legend"><i>●</i> z = −1　<em>■</em> z = 1</span></div><div class="charts">'+['原始回归','双侧残差回归','完整回归'].map((s,k)=>'<figure><figcaption>'+s+'<strong>'+fmt(nums[k])+'</strong><small>斜率</small></figcaption>'+scatter(k===1?rx:x,k===1?ry:y,[m.beta[0],0,f.beta][k],nums[k],k,z,i)+'</figure>').join('')+'</div><div class="pick"><span>联动观察</span>'+x.map((_,j)=>'<button data-id="'+j+'" aria-pressed="'+(i===j)+'">'+(j+1)+'</button>').join('')+'<span> x = '+fmt(x[i])+'　y = '+fmt(y[i])+'　残差坐标 ('+fmt(rx[i])+', '+fmt(ry[i])+')</span></div><p class="note">'+(ok?'改变 a 时 x 和 y 同步生成。竖虚线是各自拟合误差。中图先去除常数与 z 的影响，右图按 z 分组画平行拟合线。两图中同一点的竖直误差相等。':'x 已在控制空间中，残差化后每一个横坐标都是零。完整拟合仍唯一，两个斜率无法拆开。')+'</p>'
   const tuple=a=>a.map(t=>fmt(t)).join(', ')
   const row=(name,model,j)=>[name,fmt(j==null?null:model?.beta[j]),model?tuple(model.resid):'—',model?.df??'—',fmt(model?.se[j])]
   $('#detail').innerHTML='<div class="bar"><h2>Cochran 分解</h2><span>短模型减完整模型</span></div>'+(ok?'<div class="identity">'+fmt(b)+' − '+fmt(f.beta[1])+' = '+fmt(f.beta[2])+' × ('+fmt(aux.beta[1])+') = <b>'+fmt(b-f.beta[1])+'</b></div><p>长模型中 z 的系数为 '+fmt(f.beta[2])+'，用 x 和截距解释 z 得斜率 '+fmt(aux.beta[1])+'。'+(Math.abs(b-f.beta[1])<1e-9?'乘积为零，斜率没有改变。':'试着把其中一个因子调为零。')+'</p>':'<p>设计秩为 2。长模型中 x 和 z 的系数不唯一，暂停分解和单项推断。</p>')+table(['拟合方式','x 斜率','残差（依原行序）','残差自由度','斜率标准误'],[row('原始',m,1),row('残差回归 · 默认',t,0),row('完整',f,ok?1:null)])+'<p class="muted">中图只回归一列且不加截距。“默认”一行展示忽略此前投影的结果，实际推断使用完整模型一行。</p>'
  }
  bind('assoc',v=>{a=v;draw()});bind('effect',v=>{c=v;draw()})
  $('#collinear').onchange=e=>{lock=e.target.checked;$('#assoc').disabled=$('#assocN').disabled=lock;draw()}
  $('#compare').onclick=e=>{const el=e.target.closest('[data-point],[data-id]');if(!el)return;i=Number(el.dataset.point??el.dataset.id);draw();if(el.dataset.id)$('#compare [data-id="'+i+'"]').focus({preventScroll:true})}
  draw()
 }
}

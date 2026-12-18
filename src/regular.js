import {fit,dot,mean,fmt} from './math.js'
import {$,range,bind,table,eq,svg,line,txt} from './ui.js'
const n=12
export function penaltyData(rho){
 function rows(test){
  const X=[],y=[]
  for(let i=0;i<n;i++){
   const t=2*Math.PI*(i+(test ? .25 : 0))/n
   const u=Math.sqrt(2)*Math.cos(t),v=Math.sqrt(2)*Math.sin(t)
   const x2=rho*u+Math.sqrt(1-rho*rho)*v
   X.push([u,x2]);y.push(4+u+x2+(test?-.1:.45)*v+.5*Math.sqrt(2)*Math.cos(3*t))
  }
  return {X,y}
 }
 const train=rows(false),valid=rows(true),b0=mean(train.y)
 const g=[0,1].map(k=>dot(train.X.map(r=>r[k]),train.y.map(y=>y-b0))/n)
 const ols=fit(train.X,train.y.map(y=>y-b0)).beta
 return {train,valid,rho,g,ols,b0}
}
export function pathpoint(data,lambda){
 const {train,valid,b0,ols,g,rho:r}=data
 const solve=(t,u,v)=>[(t*u-r*v)/((t-r)*(t+r)),(t*v-r*u)/((t-r)*(t+r))]
 const ridge=solve(1+lambda,...g)
 const soft=u=>Math.sign(u)*Math.max(0,Math.abs(u)-lambda)
 const candidates=[[0,0],[soft(g[0]),0],[0,soft(g[1])]]
 for(const s of [-1,1])for(const t of [-1,1])candidates.push(solve(1,g[0]-lambda*s,g[1]-lambda*t))
 const lasso=candidates.find(b=>b.every((v,i)=>{
   const z=g[i]-v-r*b[1-i]
   return Math.abs(v)<1e-11?Math.abs(z)<=lambda+1e-10:Math.abs(z-lambda*Math.sign(v))<1e-10
 }))
 const mse=({X,y},b)=>mean(X.map((x,i)=>(y[i]-b0-dot(x,b))**2))
 return [ols,ridge,lasso].map(b=>({b,train:mse(train,b),valid:mse(valid,b)}))
}
function curve(data,points,k,L,lim){
 const X=x=>48+140*x,Y=y=>119-y*89/lim
 let g=''
 for(const t of [-lim,0,lim])g+=line(48,Y(t),468,Y(t),t?'#d6e1eb':'#a2b2c2',1)+txt(22,Y(t)+4,t)
 for(let i=0;i<4;i++)g+=txt(X(i),230,i)
 g+=txt(478,230,'λ')+line(X(L),20,X(L),210,'#354655',1.5,'stroke-dasharray="3 4"')
 const palette=['#165fb5','#bb5313']
 palette.forEach((c,j)=>{
  g+='<polyline fill="none" stroke="'+c+'" stroke-width="2.7" '+(j?'stroke-dasharray="7 3"':'')+' points="'+points.map((p,i)=>X(i/60)+','+Y(p[k].b[j])).join(' ')+'"/>'
  g+='<circle cx="'+X(L)+'" cy="'+Y(data[k].b[j])+'" r="5" fill="'+c+'" stroke="white" stroke-width="1.5"/>'
 })
 return svg(498,246,g,(k===1?'岭':'Lasso')+'的两条系数路径')
}
export function regular(root){
 root.insertAdjacentHTML('beforeend','<section class="panel" id="regular"><div class="bar"><h2>换一组数据，比较惩罚强度</h2><span>§ 9.4 · 10.7</span></div><p>两列相关性接近 1 时，最小训练误差还能选出验证误差最小的方法吗？</p><div class="rp">'+range('rho','训练列相关 ρ',-.98,.99,.01,.96)+range('lambda','惩罚 λ',0,3,.01,.18)+'</div><div id="curves"></div><details><summary>数据、目标函数与坐标解</summary><div id="objectives"></div></details></section>')
 $('#objectives').innerHTML='这是与诊断图分开的可复现实验。训练集、验证集各 12 行，互不复用。i = 0,…,11。训练相位 t = 2πi/12，验证相位另加 π/24。定义 u = √2 cos t，v = √2 sin t。训练两列均值 0、均方 1，验证沿用训练尺度。截距取训练响应均值 4，不惩罚。'+eq('x₁ = u,　x₂ = ρu + √(1 − ρ²) v')+eq('y = 4 + x₁ + x₂ + δv + (√2 / 2) cos(3t)')+'故意令训练 δ = 0.45，验证 δ = −0.1，模拟一段与弱方向有关的扰动发生改变。两者都是确定性构造，不用这次比较断言普遍优劣。频繁按验证误差选参后，仍要用另留的测试集评估。'+eq('岭　SSE / (2n) + λ ‖b‖² / 2　　 Lasso　SSE / (2n) + λ ‖b‖₁')+'令 G = XᵀX/n，g = Xᵀ(y − 4)/n。岭的梯度为零给 (G + λI)b = g。在 G 的弱方向上，λ 对小特征值的相对改动最大。Lasso 对非零坐标要求 gⱼ − (Gb)ⱼ = λ sign(bⱼ)，为零时左侧绝对值至多 λ。这里只需枚举两列的零与正负组合即可验解。相关系数限制在开区间 (−1,1) 内，故 G 正定、解唯一。'
 function update(){
  const d=penaltyData(+$('#rho').value),L=+$('#lambda').value,res=pathpoint(d,L)
  const points=Array.from({length:181},(_,i)=>pathpoint(d,i/60))
  const lim=Math.max(1,Math.ceil(Math.max(...points.flatMap(t=>t.flatMap(o=>o.b.map(Math.abs))))))
  const best=res.reduce((a,x,i)=>x.valid<res[a].valid-1e-10?i:a,0)
  const names=['OLS','岭回归','Lasso']
  $('#curves').innerHTML='<div class="legend muted"><i>━</i> b₁ 实线　<em>┄</em> b₂ 断线　竖线为所选 λ，左端为 OLS</div><div class="rp">'+[1,2].map(k=>'<figure><figcaption>'+names[k]+'</figcaption>'+curve(res,points,k,L,lim)+'</figure>').join('')+'</div>'+table(['方法','b₁','b₂','训练 MSE','验证 MSE'],res.map((t,i)=>[names[i],...t.b.map(x=>fmt(x,4)),fmt(t.train,4),fmt(t.valid,4)]))+'<p class="note">'+(L===0?'惩罚为零，三种方法重合。':'这组参数下，验证 MSE 最小的方法为 '+res.map((r,i)=>Math.abs(r.valid-res[best].valid)<1e-9?names[i]:'').filter(Boolean).join('、')+'。同一个 λ 在两种目标中含义不同。')+'</p>'
 }
 bind('rho',update);bind('lambda',update);update()
}

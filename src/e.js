import {fit,fmt,jStat} from './math.js'
import {$,range,bind,table,metric,eq,line,txt,svg} from './ui.js'

// Symmetric perturbations sum to zero, so the 12 reference rows fit y = 1 + x/2.
const moving=12, green='#206943', amber='#c05a12', ink='#2a5e94', pale='#e1e9ee'
const presets=[['斜率反转',7,-4],['远而贴线',7,4.5],['中心偏高',0,6.5],['普通观测',1,1.8]]
export function eData(px=7,py=-4){
 const x=Array.from({length:moving},(_,i)=>(6*i-33)/10)
 const noise=[.3,-.6,.5,-.3,-.2,.3]
 const y=x.map((t,i)=>1+.5*t+noise[Math.min(i,moving-1-i)])
 return {x:[...x,px],y:[...y,py]}
}

export function eDiagnose(x,y,constant=false){
 const m=fit(x.map(t=>constant?[1]:[1,t]),y),n=y.length
 const {df,sse,rank,hat,resid}=m
 const mse=df>0&&sse>0?sse/df:null
 const loo=[],std=[],ext=[],cook=[]
 let press=0
 for(let i=0;i<n;i++){
  const h=hat[i],den=1-h,e=resid[i]
  const z=den>1e-10?e/den:null
  const r=mse!==null&&z!==null?e/Math.sqrt(mse*den):null
  const reduced=z===null?0:sse-z*e
  loo.push(z)
  std.push(r)
  ext.push(df>1&&reduced>1e-12*sse?e/Math.sqrt(den*reduced/(df-1)):null)
  cook.push(r===null?null:r*r*h/(rank*den))
  press=press===null||z===null?null:press+z*z
 }
 const order=std.map((_,i)=>i).filter(i=>std[i]!==null).sort((a,b)=>std[a]-std[b]||a-b)
 const quantile=std.map(()=>null)
 order.forEach((i,j)=>{quantile[i]=jStat.normal.inv((j+.5)/order.length,0,1)})
 const score=k=>mse===null?null:n*Math.log(sse/n)+k*rank
 return {...m,mse,loo,std,ext,cook,press,quantile,aic:score(2),bic:score(Math.log(n))}
}

const pos={left:43,right:321,top:24,bottom:190}
function plot(title,xlab,ylab,x,y,bounds,chosen,extra){
 const [x0,x1,y0,y1]=bounds
 const {left:L,right:R,top:T,bottom:B}=pos
 const X=t=>L+(t-x0)*(R-L)/(x1-x0),Y=t=>B-(t-y0)*(B-T)/(y1-y0)
 let s=txt(L,T-10,ylab,'style="text-anchor:start;font-weight:600"')+txt((L+R)/2,230,xlab)
 for(let j=0;j<=4;j++){
  const a=x0+j*(x1-x0)/4,b=y0+j*(y1-y0)/4
  s+=line(X(a),T,X(a),B,pale,1)+txt(X(a),B+17,fmt(a,2))
  s+=line(L,Y(b),R,Y(b),Math.abs(b)<1e-9?'#97a6b7':pale,1)+txt(L-6,Y(b)+4,fmt(b,2),'style="text-anchor:end"')
 }
 s+=extra(X,Y)
 const order=x.map((_,i)=>i).filter(i=>i!==moving&&i!==chosen)
 if(chosen!==moving)order.push(chosen)
 order.push(moving)
 for(const i of order){
  const color=i===moving?amber:ink
  const symbol=i===moving?'<path d="M0 -8 L8 0 L0 8 L-8 0 Z"/>':'<circle r="4.6"/>'
  s+='<g data-point="'+i+'" transform="translate('+X(x[i])+' '+Y(y[i])+')" fill="'+color+'" stroke="white" stroke-width="1.3"><title>第 '+(i+1)+' 行 · '+fmt(x[i])+', '+fmt(y[i])+'</title><circle r="11" fill="transparent" stroke="none"/>'+symbol
  if(i===chosen)s+='<circle r="10.5" fill="none" stroke="'+color+'" stroke-width="1.9"/>'
  s+='</g>'
 }
 return svg(342,238,s,title+'。横轴为'+xlab+'，纵轴为'+ylab+'，菱形表示第 13 行。')
}

function readout(x,y,m,i){
 const {hat,std,cook}=m,n=y.length
 const hi=hat[i]>2*m.rank/n,out=Math.abs(std[i])>2,infl=cook[i]>4/n
 let s=hi?'横坐标远离样本中心，杠杆高。':'杠杆未越过参考线。'
 if(out)s+='标准化残差的绝对值超过 2。'
 if(infl)s+='删除这行改变了整条线，查看下方的两组系数。'
 else if(hi)s+='但它贴近当前趋势，删除后整体预测变化较小。'
 else s+='按当前参考线，删除后的整体变化较小。'
 return '<b>第 '+(i+1)+' 行</b>　('+fmt(x[i])+', '+fmt(y[i])+')。'+s
}

const choices=[['aic','AIC'],['bic','BIC'],['press','PRESS']]
export const E={
 id:'E',label:'回归诊断',ref:'8.5 · 8.7 · 10.2',title:'一个点能把斜率拉反吗？',
 tags:'异常点 残差 Q-Q QQ 影响 Cook 杠杆 选模 AIC BIC PRESS',
 guess:['一个横坐标很远的点，若正好落在原拟合线上，加入后斜率会变吗？',['会变','不变'],1,'选“远而贴线”。原直线对新点的残差为零，因此不需要移动。'],
 steps:[
  ['为什么有些点能把拟合线拉向自己？','对含截距的直线，先把 x 中心化，常数列和中心化列就正交了。两列各自投影的对角元相加，给出杠杆。'+eq('hᵢ = 1/n + (xᵢ − x̄)² / Σⱼ(xⱼ − x̄)²')+'因为 ŷ = Hy，改变 yᵢ 一个单位，自己的拟合值就改变 hᵢ 个单位。故 hᵢ 只看设计。若误差协方差为 σ²I，则 Var(eᵢ) = σ²(1 − hᵢ)，比较残差前先按各自的尺度调整。'+eq('s² = SSE / (n − p)　　 rᵢ = eᵢ / [s √(1 − hᵢ)]')+'这里 p 是模型秩，包含截距。精确直线拟合使 s 为零，不能再学生化。'],
  ['为什么删点要除以 1 − hᵢ？','设 dᵢ = yᵢ − ŷ₍₋ᵢ₎(xᵢ)。把 yᵢ 替换成删点模型在该处的预测，补回来的这一行残差为零，仍满足正规方程。全部拟合值恰好减少 H 的第 i 列乘 dᵢ。'+eq('dᵢ = eᵢ + hᵢdᵢ　⇒　dᵢ = eᵢ / (1 − hᵢ)')+'正交投影矩阵满足 HᵀH = H，所以第 i 列的模平方是 hᵢ。把全部原设计点的拟合值变化平方相加，除以 p s²，就得到 Cook 距离。'+eq('Dᵢ = hᵢdᵢ² / (p s²) = (rᵢ²/p) · hᵢ/(1 − hᵢ)')+'高杠杆会放大影响，但点恰在拟合线上时 dᵢ = 0。若 hᵢ = 1，删去该行会损失一个独立方向，这个公式失效。'],
  ['怎样读 Q–Q 图和外学生化残差？','将 rᵢ 从小到大排，第 j 个数对照标准正态的 (j − 0.5)/n 分位数。两端向外弯可提示厚尾，先排查均值弯曲、异方差和单点牵引。rᵢ 共享 s 且相互相关，图形不能单独证明正态。'+eq('s₍₋ᵢ₎² = [SSE − eᵢdᵢ] / (n − p − 1)　　tᵢ = eᵢ / [s₍₋ᵢ₎ √(1 − hᵢ)]')+'分子先增加全样本拟合损失 hᵢdᵢ²，再去掉第 i 行的 dᵢ²。删点后同秩，若线性均值正确且误差独立同方差正态，删点预测误差独立于删点残差平方和，事先指定的 tᵢ 服从自由度 n − p − 1 的 t 分布。看完所有点再挑最大值，不享有同样的单项检验保证。'],
  ['为什么训练误差更小仍会落选？','同一批原始观测上比较两个含截距模型，x 和 y 没有标准化。正态同方差工作模型以 SSE/n 估计方差，代回负二倍对数似然，去掉与模型无关的项。'+eq('AIC = n log(SSE/n) + 2p　　 BIC = n log(SSE/n) + p log n')+'固定这两个候选时，留一法每次以其余 12 行重新估计系数，被留出的一行只参与当次验证。'+eq('PRESS = Σᵢ dᵢ²　　留一均方误差 = PRESS / n')+'三者分别取小。训练 SSE 随加列不增，高杠杆点却可能使留一预测不稳定。用 PRESS 选择后若要估计整套选模策略的误差，需要独立测试或再做一层外部验证。']
 ],
 quiz:['已知 p = 2，两个点的标准化残差都为 1。杠杆分别为 0.2 和 0.6，后者的 Cook 距离是前者几倍？',['3 倍','6 倍','9 倍'],1,'相同的 r²/p 抵消。0.6/0.4 除以 0.2/0.8 得 6。'],
 mount(root){
  const get=q=>$(q,root)
  const figures=[['eScatter','原始观测','斜率'],['eResidual','残差图','原始残差 e'],['eQQ','正态 Q–Q 图','标准化残差 r'],['eCook','影响图','Cook 距离 D']]
  root.innerHTML='<div class="stage"><aside class="controls"><h2>移动第 13 行</h2>'+range('eX','横坐标 x',-8,8,.1,7)+range('eY','响应 y',-5,7,.1,-4)+'<div class="choices" style="display:grid;grid-template-columns:1fr 1fr">'+presets.map(([name],i)=>'<button data-ecase="'+i+'">'+name+'</button>').join('')+'</div><p class="muted">拖动首图的菱形，四图同时更新。实线拟合全部数据，虚线只拟合固定的 12 行，得到 y = 1 + 0.5x。点选圆点查看该行。</p></aside>'+
   '<div class="viz"><div class="bar"><h2>从残差到影响</h2><span class="legend"><i>●</i> 固定观测　<em>◆</em> 第 13 行　◎ 当前行</span></div>'+
   '<div class="charts" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">'+figures.map(([id,name,stat],j)=>'<figure><figcaption>'+name+'<strong id="'+id+'Value"></strong><small>'+stat+'</small></figcaption><div id="'+id+'"'+(j===0?' style="touch-action:none;cursor:crosshair"':'')+'></div></figure>').join('')+'</div>'+
   '<div class="bar"><label for="eRow">查看观测　<select id="eRow">'+Array.from({length:13},(_,i)=>'<option value="'+i+'">第 '+(i+1)+' 行</option>').join('')+'</select></label><button id="eMax">查看最大 Cook 距离</button></div><p class="note" id="eNote" aria-live="polite"></p></div></div>'+
   '<section class="panel"><div class="bar"><h2 id="eHeading"></h2><span>同一组原始数据，直线含截距</span></div><div id="eDetails"></div><details><summary>逐行核对诊断量</summary><div id="eRows"></div></details></section>'+
   '<section class="panel"><div class="bar"><h2>加入 x 值得吗？</h2><label>判断依据　<select id="eCriterion">'+choices.map(([k,s])=>'<option value="'+k+'">'+s+'</option>').join('')+'</select></label></div><div id="eScores"></div><div class="choices"><button data-emodel="0">只用截距</button><button data-emodel="1">截距加 x</button></div><p class="note" id="eFeedback" aria-live="polite"></p></section>'
  let px=7,py=-4,i=moving,models,drag=null
  const scatter=get('#eScatter')
  function rowSelect(j){i=j;draw()}
  function move(x,y){
   px=Math.max(-8,Math.min(8,Math.round(10*x)/10))
   py=Math.max(-5,Math.min(7,Math.round(10*y)/10))
   for(const [key,v] of [['eX',px],['eY',py]])get('#'+key).value=get('#'+key+'N').value=v
   rowSelect(moving)
  }
  function compare(selected){
   const key=get('#eCriterion').value
   const difference=models[1][key]-models[0][key],tie=Math.abs(difference)<1e-9
   const cols=[key,...choices.map(c=>c[0]).filter(c=>c!==key)]
   get('#eScores').innerHTML=table(['模型',...cols.map(c=>c.toUpperCase()),'秩 p','SSE'],models.map((v,j)=>[
    j?'截距加 x':'只用截距',...cols.map(c=>c===key?'<b>'+fmt(v[c],4)+'</b>':fmt(v[c],4)),v.rank,fmt(v.sse,4)
   ]))
   const best=difference<0?1:0
   root.querySelectorAll('[data-emodel]').forEach((btn,k)=>{btn.className=k!==selected?'':tie||k===best?'yes':'no'})
   get('#eFeedback').textContent=selected==null?'同一批 13 行，三种准则均取小。按当前准则点选你认为更好的模型。':(tie?'两者在数值精度内打平。':(selected===best?'正确。':'再比较数值。')+'加入 x 后 '+key.toUpperCase()+(difference<0?' 减少 ':' 增加 ')+fmt(Math.abs(difference),4)+'。')+(key==='press'?'每行都恰好留出验证一次。':'每增加一个独立参数，惩罚增加 '+(key==='bic'?'log(13) ≈ 2.565。':'2。'))
  }
  function draw(){
   const {x,y}=eData(px,py),n=y.length
   const m=eDiagnose(x,y),reduced=fit(x.filter((_,j)=>j!==i).map(t=>[1,t]),y.filter((_,j)=>j!==i))
   const ref=i===moving?reduced:fit(x.slice(0,-1).map(t=>[1,t]),y.slice(0,-1))
   const {beta:b,resid:e,hat:h,cook:D,fitted:f,std:r}=m
   models=[eDiagnose(x,y,true),m]
   root.querySelectorAll('[data-ecase]').forEach((btn,j)=>btn.setAttribute('aria-pressed',px===presets[j][1]&&py===presets[j][2]))
   get('#eRow').value=i
   figures.forEach(([id],j)=>get('#'+id+'Value').textContent=fmt([b[1],e[i],r[i],D[i]][j]))
   scatter.innerHTML=plot('原始观测','横坐标 x','响应 y',x,y,[-8,8,-5,7],i,(X,Y)=>{
    function trend([a,t],dash){
     let l=-8,u=8
     if(Math.abs(t)>1e-9){
      const q=(-5-a)/t,z=(7-a)/t
      l=Math.max(l,Math.min(q,z));u=Math.min(u,Math.max(q,z))
     }
     return line(X(l),Y(a+l*t),X(u),Y(a+u*t),dash?'#647389':green,2.3,dash?'stroke-dasharray="6 4"':'')
    }
    return trend(ref.beta,true)+trend(b,false)+line(X(x[i]),Y(y[i]),X(x[i]),Y(f[i]),amber,2,'stroke-dasharray="3 2"')
   })
   const spread=Math.ceil(Math.max(...e.map(Math.abs))),lo=Math.floor(Math.min(...f)),hi=Math.ceil(Math.max(...f))
   get('#eResidual').innerHTML=plot('残差与拟合值','拟合值','残差 e',f,e,[lo,Math.max(lo+1,hi),-spread,spread],i,(X,Y)=>line(X(f[i]),Y(0),X(f[i]),Y(e[i]),amber,1.6))
   const qMax=Math.max(2,Math.ceil(Math.max(...r.map(Math.abs))))
   get('#eQQ').innerHTML=plot('正态分位数对照','标准正态分位数','标准化残差 r',m.quantile,r,[-2,2,-qMax,qMax],i,(X,Y)=>line(X(-2),Y(-2),X(2),Y(2),'#647389',1.6,'stroke-dasharray="6 4"'))
   const lim=Math.ceil(Math.max(.4,...D)*5)/5,hRef=2*m.rank/n,dRef=4/n
   get('#eCook').innerHTML=plot('杠杆与 Cook 距离','杠杆值 h','Cook 距离 D',h,D,[0,.6,0,lim],i,(X,Y)=>line(X(hRef),Y(0),X(hRef),Y(lim),green,1.4,'stroke-dasharray="4 3"')+line(X(0),Y(dRef),X(.6),Y(dRef),green,1.4,'stroke-dasharray="4 3"'))
   get('#eNote').innerHTML=readout(x,y,m,i)
   get('#eHeading').textContent='删去第 '+(i+1)+' 行会怎样？'
   const row=(name,v)=>[name,fmt(v.beta[0]),fmt(v.beta[1]),fmt(v.sse),v.df,fmt(v.beta[0]+v.beta[1]*x[i])]
   get('#eDetails').innerHTML='<div class="metrics" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr))">'+metric('杠杆 h',fmt(h[i]))+metric('Cook 距离 D',fmt(D[i]))+metric('外学生化残差 t',fmt(m.ext[i]))+metric('留一预测误差 d',fmt(m.loo[i]))+'</div>'+
    table(['直线拟合','截距','斜率','SSE','残差自由度','在 x = '+fmt(x[i])+' 处预测'],[row('全部',m),row('删去第 '+(i+1)+' 行',reduced)])+
    '<p>斜率改变量为 '+fmt(reduced.beta[1]-b[1])+'。用全部原始横坐标比较两条线，拟合值变化的平方和为 '+fmt(D[i]*m.rank*m.mse)+'，除以 p s² = '+fmt(m.rank*m.mse)+' 即得 Cook 距离。</p>'+
    '<p class="note">影响图竖线 h = 2p/n，横线 D = 4/n，本例恰好都为 '+fmt(dRef)+'。它们和 |r| = 2 都只是排查线索。先核实记录和模型，再报告保留与去掉该行的结论。两套拟合使用不同行，不能直接按 SSE 评优。</p>'
   get('#eRows').innerHTML=table(['行','x','y','拟合值','e','r','t','h','D','d'],x.map((v,j)=>[j+1,...[v,y[j],f[j],e[j],r[j],m.ext[j],h[j],D[j],m.loo[j]].map(a=>fmt(a))]))
   compare()
  }
  bind('eX',v=>move(v,py));bind('eY',v=>move(px,v))
  root.querySelectorAll('[data-ecase]').forEach((b,j)=>{b.onclick=()=>move(presets[j][1],presets[j][2])})
  root.querySelectorAll('[data-emodel]').forEach((b,j)=>{b.onclick=()=>compare(j)})
  get('#eCriterion').onchange=()=>compare()
  get('#eRow').onchange=e=>rowSelect(+e.target.value)
  get('#eMax').onclick=()=>{const d=models[1].cook;rowSelect(d.indexOf(Math.max(...d)))}
  get('.viz').addEventListener('click',event=>{
   const point=event.target.closest('[data-point]')
   if(point)rowSelect(+point.dataset.point)
  })
  function locate(event){
   const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(get('#eScatter svg').getScreenCTM().inverse())
   move(-8+16*(p.x-pos.left)/(pos.right-pos.left),7-12*(p.y-pos.top)/(pos.bottom-pos.top))
  }
  scatter.onpointerdown=event=>{
   if(drag!==null||event.button!==0)return
   const point=event.target.closest('[data-point]')
   if(point&&+point.dataset.point!==moving)return
   drag=event.pointerId
   scatter.setPointerCapture(drag)
   if(point)rowSelect(moving)
   else locate(event)
  }
  scatter.onpointermove=event=>{if(drag===event.pointerId)locate(event)}
  scatter.onlostpointercapture=scatter.onpointercancel=scatter.onpointerup=event=>{if(drag===event.pointerId)drag=null}
  draw()
 }
}

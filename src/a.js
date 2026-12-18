import {dot, fit, fmt, fTail} from './math.js'
import {$, range, bind, table, metric, eq, line, txt, svg} from './ui.js'

const X0 = [-2,-1,0,1,2], Y0 = [1,0,2,2,5]
const blue = '#215faf', green = '#186e72', orange = '#b14c12'
const models = ['只含截距','加入 x','再加入 2x']
const tuple = arr => '(' + arr.map(v => fmt(v)).join(', ') + ')'

// Each fit is made on exactly the same responses. The last column is redundant.
export function nested(x,y) {
  if (!Array.isArray(x) || !Array.isArray(y) || !x.length || x.length !== y.length) {
    throw new Error('请输入相同数量的非空坐标')
  }
  const m0 = fit(x.map(() => [1]), y)
  const m1 = fit(x.map(t => [1,t]), y)
  const m2 = fit(x.map(t => [1,t,2*t]), y)
  const q = m1.rank - m0.rank
  const extra = Math.max(0, m0.sse - m1.sse)
  const stat = q > 0 && m1.df > 0 && m1.sse > 0 ? extra/q/(m1.sse/m1.df) : null
  const F = Number.isFinite(stat) ? stat : null
  return {m0,m1,m2,F,p:F === null ? null : fTail(F,q,m1.df)}
}

const L = 29, R = 346, T = 15, H = 245
const X = x => L+(x+3)*(R-L)/6
const Y = (y,{lo,hi}) => H-(y-lo)*(H-T)/(hi-lo)
const clamp = (x,lo,hi) => Math.round(10*Math.max(lo,Math.min(hi,x)))/10
const selectY = fitted => ({lo:Math.floor(Math.min(-2,...fitted)+1e-9),hi:Math.ceil(Math.max(6,...fitted)-1e-9)})
const ring = (x,y,r,fill,stroke,w=1) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'

function scatter(x,y,m,windowY) {
  const yPos = v => Y(v,windowY)
  let s = '<defs><clipPath id="a-clip"><rect x="'+L+'" y="'+T+'" width="'+(R-L)+'" height="'+(H-T)+'"/></clipPath></defs>'
  for (let k=-3;k<=3;k++) {
    s += line(X(k),T,X(k),H,k===0?'#a2b3c5':'#e1e8f0',1) + txt(X(k),H+19,k)
  }
  for (let k=windowY.lo;k<=windowY.hi;k++) {
    const py = yPos(k)
    s += line(L,py,R,py,k===0?'#a2b3c5':'#e1e8f0',1)
    if (k%2===0) s += txt(13,py+4,k)
  }
  s += txt(R+13,H+19,'x') + txt(L,T-6,'y')
  s += '<g clip-path="url(#a-clip)">'
  const [b0,b1=0,b2=0] = m.beta
  const height = t => yPos(b0+(b1+2*b2)*t)
  if (m.rank===2 || m.beta.length===1) s += line(L,height(-3),R,height(3),green,2.5)
  for (let i=0;i<x.length;i++) {
    s += line(X(x[i]),yPos(y[i]),X(x[i]),yPos(m.fitted[i]),orange,2,'stroke-dasharray="4 3"')
  }
  s += '</g>'
  m.fitted.forEach((v,i) => {if (v>=windowY.lo-1e-9 && v<=windowY.hi+1e-9) s += ring(X(x[i]),yPos(v),3.6,'white',green,1.7)})
  return s
}

// Exact two-dimensional coordinates in orthogonal directions y-hat and e.
// Do not draw a right angle when one vector has zero length.
function projection(m,y) {
  const f = Math.sqrt(dot(m.fitted,m.fitted)), r = Math.sqrt(m.sse)
  const norm = Math.hypot(...y)
  const scale = Math.min(f>0 ? 173/f : Infinity, r>0 ? 124/r : Infinity)
  const dx = norm>0 && f>norm*1e-12 ? f*scale : 0
  const dy = r>0 ? r*scale : 0
  const a = 28,b = 161,px = a+dx,py = b-dy
  let s = line(9,b,236,b,'#b9c7d6',1,'stroke-dasharray="3 3"')
  if (dx>0 && dy>0) {
    s += line(a,b,px,py,blue,2.5)
    const k = Math.min(10,dx/3,dy/3)
    s += line(px-k,b-k,px,b-k,'#647b8e',1.2) + line(px-k,b-k,px-k,b,'#647b8e',1.2)
  }
  if (dx>0) s += line(a,b,px,b,green,3)
  if (dy>0) s += line(px,b,px,py,orange,2.6,'stroke-dasharray="5 3"')
  s += ring(a,b,3,'#52667c','white')
  if (dx>0) s += ring(px,b,4,'white',green,2)
  if (norm>0) s += ring(px,py,4,blue,'white')
  s += txt(a-8,b+18,'O')
  if (dx>30) s += txt(a+dx/2,b+18,'ŷ','style="fill:'+green+'"')
  if (dy>27) s += txt(px+12,b-dy/2+4,'e','style="fill:'+orange+'"')
  s += txt(px,py-11,norm===0?'y = ŷ = 0':!dx?'y = e':!dy?'y = ŷ':'y','style="fill:'+blue+'"')
  const label = '响应向量长度 '+fmt(norm)+'，拟合长度 '+fmt(f)+'，残差长度 '+fmt(r)
  return '<p class="a-lengths">‖ŷ‖ = '+fmt(f)+'　‖e‖ = '+fmt(r)+'</p>'+svg(242,192,s,label) + '<p class="a-pyth">‖y‖² = ‖ŷ‖² + ‖e‖²<br><b>'+
    fmt(dot(y,y))+' ≈ '+fmt(f*f)+' + '+fmt(m.sse)+'</b></p>'
}

function testText(q,idx) {
  if (idx===0) return '只用常数拟合，最优高度是样本均值。加入 x 后，观察残差平方和减少了多少。'
  if (idx===2) return '2x 是已有列的倍数。秩差为 0，新增均方的分母为 0，无法做偏 F 检验。'
  if (q.m1.rank===1) return '所有 x 相同，常数列已能表示 x。秩差为 0，无法检验斜率。'
  if (q.m1.df<=0) return '残差自由度为 0，无法估计误差方差，检验停用。'
  if (q.m1.sse===0) return '所有点都在拟合线上，误差均方为 0。通常的 F 检验没有可用的分母。'
  if (q.F===null) return '统计量超出数值范围，检验停用。'
  const p = q.p < 1e-8 ? '&lt; 10⁻⁸' : '= '+fmt(q.p,5)
  return '检验 H₀：斜率为 0。F(1, '+q.m1.df+') = <b>'+fmt(q.F)+'</b>，右尾 p '+p+
    '。在 5% 水平'+(q.p<.05?'拒绝':'不拒绝')+'原假设。此结论以固定设计、线性均值正确及独立同方差正态误差为前提。'
}

export const A = {
  id:'A',label:'最小二乘',ref:'4.1 · 7.4',title:'多放一列，拟合会更好吗？',
  tags:'正交投影 最小二乘 线性相关 重复列 嵌套模型 残差 秩 偏 F 检验',
  guess:['已经有 x 再加入 2x，残差平方和会怎样？',['减小','不变','增大'],1,'试着切换后两个模型。列数变了，能拟合出的向量集合却相同。'],
  steps:[
    ['为什么图上沿竖直方向量误差？',
      '固定横坐标，模型在每个 xᵢ 上给出读数 ŷᵢ。第 i 个误差 eᵢ = yᵢ − ŷᵢ 是纵坐标之差。我们只改变纵向预测，不移动观测去寻找离直线最近的点。'+
      eq('S(b) = ∑ (yᵢ − b₀ − b₁xᵢ)² = ‖y − Xb‖²')+
      '把五个读数叠成一个向量后，所有可选的拟合值恰好组成 X 的列空间。第二幅图把拟合与残差两个向量放在同一平面里，保留长度和夹角。'],
    ['正交性怎样保证全局最小？',
      '令 e = y − Xb̂。把系数向任意方向 h 移动 t 步，考察平方和变化。'+
      eq('S(b̂ + th) − S(b̂) = −2t hᵀXᵀe + t²‖Xh‖²')+
      '如果一次项非零，取合适符号的小步就能降低损失。因此极小处必须有 Xᵀe = 0。反过来，若满足这个条件，变化量只剩非负的平方项。拟合值 Xb̂ 在列空间内，所以它与 e 正交。这一步不要求正态误差。'],
    ['系数不唯一，为什么预测值仍相同？',
      '若另一个解也最小，上式的平方项只能是零。因此两解之差落在 X 的零空间里，它们在这组设计点上的拟合完全一样。'+
      eq('b₀ + b₁x + b₂(2x) = b₀ + (b₁ + 2b₂)x')+
      '当 x 有变化时，合并斜率可唯一确定。将 b₂ 增加 t、b₁ 减少 2t，拟合线不动。若 x 全相同，只确定该横坐标处的拟合值，无法唯一确定整条直线。'],
    ['F 的分子为什么要按秩差平均？',
      '同一批观测上，简约空间包含在完整空间内。完整投影 P₁ 减简约投影 P₀，得到新增方向的正交投影 Q。Q 的秩 q 等于两秩之差，且 Q(I − P₁) = 0。'+
      eq('SSE₀ − SSE₁ = ‖Qy‖²　　F = [(SSE₀ − SSE₁)/q] / [SSE₁/(n − r₁)]')+
      '固定设计下，若零假设正确且误差独立同分布为 N(0, σ²)，σ² &gt; 0，新增部分和完整残差都只有噪声。两个投影正交且联合正态，两平方和除以 σ² 后是独立的中心卡方，自由度分别为 q 和 n − r₁。按各自维数平均再取比，噪声尺度抵消。要求两个自由度都为正，且观测到的分母不为零。']
  ],
  quiz:['五个 x 全相同，加入 x 与 2x 后，完整模型的残差自由度是多少？',['2','3','4'],2,'三列只能张成一个常数方向。残差空间维数为 5 − 1 = 4。'],
  mount(root) {
    const find = s => $(s,root)
    let x = [...X0], y = [...Y0], idx = 1, active = 0, shift = 0
    let drag = null, windowY = {lo:-2,hi:6}
    root.innerHTML = '<div class="stage a-stage"><aside class="controls">'+
      '<h2>切换模型</h2><div class="a-switch">'+models.map((name,j)=>
        '<button data-model="'+j+'"><span>M'+j+'</span> '+name+'</button>').join('')+'</div>'+
      '<div class="pick a-pick" aria-label="选择要移动的观测">'+x.map((_,i)=>'<button data-a-index="'+i+'" aria-label="选择观测 '+(i+1)+'">'+(i+1)+'</button>').join('')+'</div>'+
      range('a-x','横坐标 x',-3,3,.1,x[0])+range('a-y','纵坐标 y',-2,6,.1,y[0])+
      '<div class="a-presets"><button id="a-constant">令 x 全相同</button><button id="a-linear">精确直线</button></div>'+
      '<p class="muted">选编号或拖动点。聚焦图中的点后用方向键移动，按住 Shift 每次移动 1。</p></aside>'+
      '<div class="viz"><div class="bar"><h2 id="a-fit"></h2><span class="legend"><i>●</i> 观测　<b class="a-open">○</b> 拟合　<em>┊</em> 残差</span></div>'+
      '<div class="a-figures"><figure><figcaption>散点图 · 移动蓝点</figcaption>'+
      '<svg id="a-scatter" viewBox="0 0 370 272" role="group" aria-label="横轴 x，纵轴 y。可拖动五个观测点，也可用方向键。"><g id="a-lines"></g>'+
      x.map((_,i)=>'<g data-point="'+i+'" tabindex="0" role="button" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"><circle r="15" fill="transparent"/><circle class="a-ring" r="12"/><circle r="8.5" fill="'+blue+'" stroke="white" stroke-width="1.5"/><text text-anchor="middle" y="3.5">'+(i+1)+'</text></g>').join('')+
      '</svg></figure><figure><figcaption>响应空间 · 拟合与残差</figcaption><div id="a-projection"></div></figure></div>'+
      '<div class="metrics" id="a-metrics"></div><p class="note" id="a-test" aria-live="polite"></p></div></div>'+
      '<section class="panel"><div class="bar"><h2>同一批观测，逐步加列</h2><span>ΔSS 为上一步 SSE 减当前 SSE</span></div>'+
      '<div id="a-models"></div><div id="a-shift-wrap" hidden>'+range('a-shift','改变重复列系数 · t',-2,2,.1,0)+'</div>'+
      '<p id="a-coeff"></p><p class="muted a-tol">系数由奇异值分解求得，保留大于最大奇异值 10⁻¹⁰ 倍的方向。近共线时按此数值秩处理。秩差为零的步骤不提供检验。</p></section>'+
      '<section class="panel"><div class="bar"><h2>从竖直线段到正交向量</h2><span id="a-inner"></span></div><div id="a-observations"></div>'+
      '<p>散点图每条竖线量的是同一 x 处的纵坐标差，它不必垂直于回归线。把五个差依次放在一起，才得到响应空间中的残差向量 e。投影图在拟合与残差张成的平面中等比例画出 y = ŷ + e，垂直的是残差方向和设计矩阵的列空间。零向量没有方向。</p></section>'

    const plot = find('#a-scatter')
    const points = [...plot.querySelectorAll('[data-point]')]
    const switches = [...root.querySelectorAll('[data-model]')]
    const picks = [...root.querySelectorAll('[data-a-index]')]
    const pressed = (el,v) => el.setAttribute('aria-pressed',String(v))
    const sync = (key,v) => {
      find('#a-'+key).value = v
      find('#a-'+key+'N').value = v
    }
    function draw() {
      const q = nested(x,y), all = [q.m0,q.m1,q.m2], m = all[idx]
      const adjustable = idx===2 && m.rank===2
      if (!drag) windowY = selectY(m.fitted)
      const b = m.beta.slice()
      if (adjustable) { b[1]-=2*shift; b[2]+=shift }
      const slope = (m.beta[1] ?? 0) + 2*(m.beta[2] ?? 0)
      const formula = idx>0 && m.rank===1 ? '拟合高度 '+fmt(m.fitted[0]) :
        'ŷ = '+fmt(b[0])+(idx===0 || Math.abs(slope)<1e-12 ? '' : (slope<0?' − ':' + ')+(Math.abs(Math.abs(slope)-1)<1e-12?'':fmt(Math.abs(slope)))+'x')
      find('#a-fit').textContent = 'M'+idx+'　'+formula
      find('#a-lines').innerHTML = scatter(x,y,m,windowY)
      points.forEach((p,i) => {
        p.setAttribute('transform','translate('+X(x[i])+' '+Y(y[i],windowY)+')')
        p.setAttribute('aria-label','观测 '+(i+1)+'，x 为 '+x[i]+'，y 为 '+y[i]+'，残差 '+fmt(m.resid[i]))
        pressed(p,i===active)
        pressed(picks[i],i===active)
      })
      switches.forEach((el,j)=>pressed(el,j===idx))
      sync('x',x[active]); sync('y',y[active])
      find('#a-projection').innerHTML = projection(m,y)
      find('#a-metrics').innerHTML = metric('列数 / 秩',b.length+' / '+m.rank)+metric('残差自由度',m.df)+metric('SSE',fmt(m.sse))+metric('点 '+(active+1)+' 的残差',fmt(m.resid[active]))
      const outside = m.fitted.some(v => v<windowY.lo-1e-9 || v>windowY.hi+1e-9)
      find('#a-test').innerHTML = outside ? '部分拟合值超出图框，松开后将自动调整纵轴。' : testText(q,idx)
      find('#a-models').innerHTML = table(['模型','列数','秩','残差 df','SSE','ΔSS','秩差','F','p'],
        all.map((s,k)=>['M'+k+' · '+models[k],k+1,s.rank,s.df,fmt(s.sse),
          k ? fmt(k===2 ? 0 : Math.max(0,all[0].sse-s.sse)) : '—',
          k ? s.rank-all[k-1].rank : '—',k===1?fmt(q.F):'—',
          k===1 && q.p!==null ? (q.p<1e-8?'&lt; 10⁻⁸':fmt(q.p,5)) : '—']))
      find('#a-models tbody').rows[idx].className = 'a-current'
      find('#a-shift-wrap').hidden = !adjustable
      find('#a-coeff').textContent = '当前系数 '+tuple(b)+'。'+
        (idx===0 ? '只有截距，拟合高度由所有观测共同决定。' :
          m.rank===1 ? '只有常数方向，显示最小范数解。系数不唯一，图中只标出已观测位置上的拟合值。' :
          adjustable ? '合并斜率 b₁ + 2b₂ = '+fmt(slope)+'。从最小范数解出发，把 b₂ 增加 t，把 b₁ 减少 2t，拟合和 SSE 均不变。' :
          '依次为截距与斜率。试着加入 2x，改变新列的系数。')
      const inner = m.resid.reduce((s,e)=>s+e,0)
      find('#a-inner').textContent = '∑eᵢ = '+fmt(inner)+(idx?'　xᵀe = '+fmt(dot(x,m.resid)):'')+(idx===2?'　(2x)ᵀe = '+fmt(2*dot(x,m.resid)):'')
      find('#a-observations').innerHTML = table(['观测','x','y','拟合 ŷ','残差 e','e²'],
        x.map((t,i)=>[i+1,fmt(t),fmt(y[i]),fmt(m.fitted[i]),fmt(m.resid[i]),fmt(m.resid[i]**2)]))
      find('#a-observations tbody').rows[active].className = 'a-current'
    }

    const setPoint = (a,b) => {
      x[active] = clamp(a,-3,3)
      y[active] = clamp(b,-2,6)
      draw()
    }
    switches.forEach((b,j)=>{b.onclick=()=>{idx=j;draw()}})
    picks.forEach((b,i)=>{b.onclick=()=>{active=i;draw()}})
    bind('a-x',value=>setPoint(value,y[active]))
    bind('a-y',value=>setPoint(x[active],value))
    bind('a-shift',value=>{shift=value;draw()})
    find('#a-constant').onclick = () => {x.fill(x[active]);idx=1;draw()}
    find('#a-linear').onclick = () => {x=[...X0];y=x.map(t=>2+t);idx=1;draw()}
    const local = e => new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse())
    points.forEach((point,i) => {
      point.onpointerdown = e => {
        if (drag || e.button!==0 || !e.isPrimary) return
        e.preventDefault()
        const p = local(e)
        drag = {id:e.pointerId,dx:p.x-X(x[i]),dy:p.y-Y(y[i],windowY)}
        plot.setPointerCapture(e.pointerId)
        active=i
        point.focus({preventScroll:true})
        draw()
      }
      point.onkeydown = e => {
        if (drag) return
        const move = {ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
        if (!move && e.key!=='Enter' && e.key!==' ') return
        e.preventDefault()
        active=i
        const step=e.shiftKey?1:.1
        if (move) setPoint(x[i]+step*move[0],y[i]+step*move[1])
        else draw()
      }
    })
    plot.onpointermove = e => {
      if (drag?.id!==e.pointerId) return
      const p = local(e)
      setPoint(-3+6*(p.x-drag.dx-L)/(R-L),windowY.lo+(H-p.y+drag.dy)*(windowY.hi-windowY.lo)/(H-T))
    }
    plot.onpointerup = plot.onpointercancel = plot.onlostpointercapture = e => {
      if (drag?.id!==e.pointerId) return
      drag=null
      if (plot.hasPointerCapture(e.pointerId)) plot.releasePointerCapture(e.pointerId)
      draw()
    }
    draw()
  }
}

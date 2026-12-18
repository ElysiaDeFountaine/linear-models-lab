import {$} from './ui.js'
import {B} from './b.js'
import {C} from './c.js'
import {A} from './a.js'
import {D} from './d.js'
import {E} from './e.js'
import {regular} from './regular.js'
const mods=[A,B,C,D,E]
B.tags='FWL Cochran 偏回归 混杂'
E.tags='正则化 9.4 10.7 岭回归 Lasso 选模 共线性'
A.tags='最小二乘 OLS 嵌套 额外平方和'
D.tags='ANOVA 交互 双因素'
const db='linear-lab-1'
let state={}
try{state=JSON.parse(localStorage.getItem(db)||'{}')}catch{}
if(!state||typeof state!=='object'||Array.isArray(state))state={}
let current,cleanup,seq
function save(){try{localStorage.setItem(db,JSON.stringify(state))}catch{}}
function toast(s){$('#toast').textContent=s;clearTimeout(seq);seq=setTimeout(()=>$('#toast').textContent='',2600)}
function tally(){
 $('#history').textContent='学习记录　'+mods.filter(m=>state[m.id]?.pass).length+' / '+mods.length
 $('#nav').innerHTML=mods.map(m=>'<a href="#'+m.id+'" '+(m===current?'aria-current="page"':'')+'><b>'+m.id+'</b>'+m.label+(state[m.id]?.pass?'<span class="pass" aria-label="已掌握">✓</span>':'')+'</a>').join('')
}
function ask(el,[q,opts,k,msg],end){
 el.innerHTML='<div class="query"><b>'+(end?'变式练习':'先猜一猜')+'</b><span>'+q+'</span></div><div class="choices">'+opts.map(x=>'<button>'+x+'</button>').join('')+'</div><span class="feedback" aria-live="polite"></span>'
 const btns=el.querySelectorAll('button')
 btns.forEach((b,j)=>b.onclick=()=>{
   btns.forEach((v,i)=>{v.className=i===j?(k===j?'yes':'no'):''})
   $('.feedback',el).textContent=(k===j?'正确。':end?'再想一步。':'可以动手验证。')+(end&&k!==j?'回看上面的推导或调整一个条件再试。':msg)
   if(end){const r=state[current.id]??={};r.pass=j===k;if(!r.pass)r.wrong=(r.wrong||0)+1;save();tally()}
 })
}
function show(){
 cleanup?.()
 current=mods.find(m=>m.id===location.hash.slice(1).toUpperCase())||B
 const m=current
 document.title=m.label+' · 线性模型实验室'
 document.body.dataset.id=m.id
 $('#eyebrow').textContent='实验 '+m.id+'　 /　 § '+m.ref
 $('h1').textContent=m.title
 tally()
 ask($('#guess'),m.guess,false)
 $('#lab').innerHTML=''
 cleanup=m.mount($('#lab'))
 if(m===E)regular($('#lab'))
 $('#after').innerHTML='<div class="panel"><div class="bar"><h2>分步推导</h2><button id="expand">全部展开</button></div>'+m.steps.map(([q,a],i)=>'<details><summary><span>0'+(i+1)+'</span>'+q+'</summary><div>'+a+'</div></details>').join('')+'</div><div class="panel quiz" id="quiz"></div>'
 $('#expand').onclick=()=>{const d=[...document.querySelectorAll('#after details')],on=d.some(t=>!t.open);d.forEach(t=>t.open=on);$('#expand').textContent=on?'全部收起':'全部展开'}
 ask($('#quiz'),m.quiz,true)
}
window.onhashchange=()=>{show();window.scrollTo(0,0)}
$('#reset').onclick=()=>{show();toast('已恢复本实验初始值')}
$('#share').onclick=async()=>{
 const u=location.href.split('#')[0]+'#'+current.id
 try{await navigator.clipboard.writeText(u);toast('已复制实验链接')}catch{prompt('复制此实验链接',u)}
}
const dialog=$('dialog')
$('#close').onclick=()=>dialog.close()
function menu(hist){
 $('#dialog-title').textContent=hist?'学习记录':'查找实验'
 $('#modal').innerHTML=(hist?'<p>变式答对后记为掌握。错题次数仅保存在当前浏览器。</p>':'<input id="term" placeholder="输入知识点或节号" aria-label="搜索知识点">')+'<div id="links"></div>'+(hist?'<button id="clear">清除学习记录</button>':'')
 function list(t=''){
  $('#links').innerHTML=mods.filter(m=>[m.id,m.ref,m.label,m.title,m.quiz[0],m.steps.flat().join(' '),m.tags||''].join(' ').toLowerCase().includes(t.trim().toLowerCase())).map(m=>{
   const r=state[m.id];return '<a href="#'+m.id+'">'+m.id+'　'+m.label+'<span>'+(hist?((r?.pass?'已掌握':r?.wrong?'待巩固':'未作答')+' · 错 '+(r?.wrong||0)+' 次'):'§ '+m.ref)+'</span></a>'
  }).join('')||'<p>没有找到匹配实验</p>'
  $('#links').querySelectorAll('a').forEach(a=>a.onclick=()=>{dialog.close();if(hist&&a.hash==='#'+current.id)$('#quiz').scrollIntoView()})
 }
 list()
 if(hist)$('#clear').onclick=()=>{if(confirm('清除本机学习记录？')){state={};save();tally();list()}}
 else $('#term').oninput=e=>list(e.target.value)
 dialog.showModal();$('#term')?.focus()
}
$('#history').onclick=()=>menu(true)
$('#search').onclick=()=>menu(false)
window.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();menu(false)}})
show()

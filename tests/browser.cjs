// Optional end-to-end test. Requires Playwright and a Chromium browser.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {createServer}=require('node:http')
const fs=require('node:fs'),path=require('node:path')
const out=process.argv[2]||'test-results'
const base='/linear-models-lab/'
const server=createServer((req,res)=>{
 const file=req.url===base?'index.html':req.url.slice(base.length)
 if(!req.url.startsWith(base)||!['index.html','mark.svg','style.css','app.js','licenses.txt'].includes(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'html':'text/html','css':'text/css','js':'application/javascript','svg':'image/svg+xml','txt':'text/plain'})[file.split('.').pop()]+'; charset=utf-8')
 res.end(fs.readFileSync(path.join(__dirname,'../docs',file)))
})
const ready=new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
async function run(){
 await ready;fs.mkdirSync(out,{recursive:true})
 const url='http://127.0.0.1:'+server.address().port+base
 const b=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined,headless:true})
 try{
 for(const [width,height] of [[1400,1040],[390,844],[320,744]]){
 const mobile=width<600
 const p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
 p.setDefaultTimeout(4500)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 p.on('request',r=>{if(!r.url().startsWith(url))errors.push(r.url())})
 const click=s=>mobile?p.locator(s).first().tap():p.locator(s).first().click()
 const text=s=>p.locator(s).innerText()
 const put=async(s,v)=>{await p.fill(s,String(v));await p.locator(s).press('Enter')}
 const drag=async(s,dx,dy)=>{
  const el=p.locator(s).first()
  await el.scrollIntoViewIfNeeded()
  const q=await el.boundingBox()
  const x=q.x+q.width/2,y=q.y+q.height/2
  if(mobile){
   const c=await p.context().newCDPSession(p)
   for(const [type,pts] of [['touchStart',[{x,y}]],['touchMove',[{x:x+dx,y:y+dy}]],['touchEnd',[]]])await c.send('Input.dispatchTouchEvent',{type,touchPoints:pts})
   await c.detach()
  }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:6});await p.mouse.up()
  }
 }
 const snap=async name=>{if(width!==320)await p.screenshot({path:path.join(out,name+'-'+width+'.png'),fullPage:true})}
 const widthOK=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'width '+width+' '+p.url())
 await p.goto(url)
 await p.waitForSelector('#assoc');await widthOK()
 for(const id of 'BADCE'){
  await click('nav a[href="#'+id+'"]')
  await p.waitForSelector('body[data-id="'+id+'"] #quiz button')
  await p.reload();await p.waitForSelector('body[data-id="'+id+'"] #quiz button')
  if(id==='C')await p.waitForFunction(()=>document.querySelector('#done')?.textContent.includes('已完成'))
  await widthOK()
  await snap(id)
  await click('#guess button')
  assert.ok((await text('#guess .feedback')).length>2)
  await click('#expand');assert.ok(await p.locator('#after details[open]').count()>=2)
  await widthOK()
  await click('#expand')
  const q=p.locator('#quiz button'),k={A:2,B:0,C:1,D:1,E:1}[id]
  await q.nth(k?0:1).click();assert.match(await text('#quiz .feedback'),/再想/)
  await q.nth(k).click();assert.match(await text('#quiz .feedback'),/正确/)
  if(id==='A'){
   await click('[data-model="1"]')
   assert.match(await text('#a-test'),/7.5/)
   await click('[data-model="2"]')
   assert.doesNotMatch(await text('#a-test'),/F\s*=\s*0|p\s*=\s*1/)
   await click('[data-model="0"]');await click('[data-model="1"]')
   const before=await text('#a-metrics')
   await drag('#a-scatter [data-point="0"]',20,-18)
   assert.notEqual(await text('#a-metrics'),before,'scatter drag')
   await click('#a-constant');await click('#a-linear')
  }
  if(id==='B'){
   assert.match(await text('.identity'),/2.5 − 2/)
   await click('[data-id="2"]')
   await p.locator('#assoc').press('ArrowRight');assert.equal(await p.inputValue('#assocN'),'1.1')
   await put('#assocN',0);assert.match(await text('.identity'),/= 0$/)
   await click('#collinear');assert.match(await text('#detail'),/不唯一/)
   assert.doesNotMatch(await p.locator('#compare').innerHTML(),/NaN|undefined|Infinity/)
  }
  if(id==='D'){
   assert.match(await text('#d-total'),/80/)
   await click('#d-hide');await click('#d-actions button')
   const cells=p.locator('[data-dcell]')
   for(let j=0;j<4;j++)await cells.nth(j).fill(['8','8','4','4'][j])
   await click('#d-actions button');assert.match(await text('#d-feedback'),/4 \/ 4/)
   await click('#d-none');await click('#d-with')
   await put('#d-rN',1);console.log('D r=1',await text('#d-infer'))
   assert.doesNotMatch(await text('#d-table'),/NaN|Infinity/)
   await put('#d-rN',3);await click('#d-zero')
  }
  if(id==='C'){
   await p.selectOption('#noise','het')
   await put('#repsN',100000);await put('#alphaN','.1')
   await put('#seed',524);await click('#run')
   await p.waitForFunction(()=>document.querySelector('#done')?.textContent.includes('已完成 100000'))
   const result=await text('#rates');await click('#run')
   await p.waitForFunction(()=>document.querySelector('#done')?.textContent.includes('已完成 100000'))
   assert.equal(result,await text('#rates'))
  }
  if(id==='E'){
   const before=await text('#eScatterValue')
   await drag('#eScatter [data-point="12"]',-25,-19)
   assert.notEqual(await text('#eScatterValue'),before,'diagnostic drag')
   await click('[data-ecase="1"]');await click('#eMax');await click('[data-emodel]')
   assert.ok((await text('#eFeedback')).length>0)
   await put('#lambdaN',0);assert.match(await text('#curves'),/重合/)
   await put('#rhoN',.99);await put('#lambdaN',3);await widthOK()
  }
  await click('#reset')
  if(id==='C')await p.waitForFunction(()=>document.querySelector('#done')?.textContent.includes('已完成'))
  await widthOK()
  assert.doesNotMatch(await text('#lab'),/NaN|Infinity|undefined/)
  console.log(width,id,'OK')
 }
 await click('#history');assert.equal(await p.locator('#links a').count(),5)
 assert.equal(await p.locator('#links a').filter({hasText:'已掌握'}).count(),5)
 await click('#close');await click('#search');await p.fill('#term','FWL');await click('#links a[href="#B"]')
 await p.waitForSelector('#assoc')
 await p.context().grantPermissions(['clipboard-read','clipboard-write'])
 await click('#share')
 assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),url+'#B')
 assert.deepEqual(errors,[])
 await p.close()
 }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())

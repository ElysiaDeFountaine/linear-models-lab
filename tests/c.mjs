import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {statistic,critical,generator} from '../src/c.js'
import {fit} from '../src/math.js'
const check=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' vs '+b)
function csv(n){return readFileSync(process.argv[2]+'/'+n+'.csv','utf8').trim().split(/\r?\n/).slice(1).map(x=>x.split(','))}
const gens={}
for(const [law,i,...r] of csv('c')){
 const rnd=gens[law]??=generator(37,law)
 const y=rnd(),t=statistic(y),full=fit(y.map((_,k)=>[1,k,k*k]),y)
 ;[t.total,t.diff,t.loss,t.F].forEach((a,k)=>check(a,+r[k]))
 check(full.sse,t.loss)
 check(t.total-t.loss,t.diff)
}
for(const [a,k] of csv('crit'))check(critical(+a),+k)
assert.equal(statistic(Array(20).fill(0)).F,null)
for(const [law,rnd] of Object.entries(gens)){
 let hits=0
 for(let i=0;i<20000;i++)hits+=statistic(rnd()).F>critical(.05)
 if(law==='norm')assert.ok(Math.abs(hits/20000-.05)<.01)
 console.log(law,'M=20000, alpha=.05',hits/20000)
}
console.log('C 210 组独立 QR 对照与 10 个临界值通过')

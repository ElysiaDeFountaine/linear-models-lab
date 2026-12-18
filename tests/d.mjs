import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {anova,designD} from '../src/d.js'
let m=0,p=0
for(const line of readFileSync(process.argv[2]+'/d-ref.txt','utf8').trim().split('\n')){
 const [r,...rest]=line.trim().split(/\s+/).map(Number)
 const q=anova(rest.slice(0,4*r),r)
 const v=[q.SSA,q.SSB,q.SSAB,q.SSE,q.TSS,...q.F,...q.p]
 v.forEach((t,i)=>{
  const comp=rest[4*r+i]
  const err=Math.abs(t-comp)/Math.max(1,Math.abs(comp))
  if(i<8)m=Math.max(m,err)
  else p=Math.max(p,err)
  assert.ok(err<(i<8?1e-11:1e-6))
 })
}
let total=0
for(let r=1;r<=12;r++)for(let g=-3;g<=3;g+=.25)for(const z of [true,false]){
  const q=anova(designD(r,g,z),r)
  assert.ok(Math.abs(q.SSA-16*r)<1e-10)
  assert.ok(Math.abs(q.SSB-16*r)<1e-10)
  assert.ok(Math.abs(q.SSAB-4*r*g*g)<1e-10)
  assert.ok(Math.abs(q.SSE-(z?0:8*(r-1)))<1e-10)
  assert.ok(Math.abs(q.TSS-q.SSA-q.SSB-q.SSAB-q.SSE)<1e-10)
  assert.ok(q.dfE===4*(r-1))
  if(z||r===1)assert.ok([...q.F,...q.p].every(v=>v===null))
  else assert.ok([...q.F,...q.p].every(Number.isFinite))
  ++total
}
assert.throws(()=>anova([1,2,3,4],2))
assert.throws(()=>anova([1,NaN,3,4],1))
assert.throws(()=>anova([],0))
assert.equal(anova([1,1,1,1,1,1,1,1],2).pAB,null)
console.log('R comparison max relative errors in SS/F and absolute errors in p:',m,p,'UI conditions:',total)

import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {nested} from '../src/a.js'
import {anova} from '../src/d.js'
import {dot,fit,fTail} from '../src/math.js'
const check=(a,b)=>assert.ok(Math.abs(a-b)<1e-7, a+' vs '+b)
function csv(n){return readFileSync(process.argv[2]+'/'+n+'.csv','utf8').trim().split(/\r?\n/).slice(1).map(x=>x.split(',').map(Number))}
for(const row of csv('a')){
 const x=row.slice(0,5),y=row.slice(5,10)
 const {m0,m1,m2,F}=nested(x,y)
 ;[m1.rank,m0.sse,m1.sse,...m1.beta,F].forEach((v,j)=>check(v,row[10+j]))
 check(m0.rank,1);check(m2.rank,m1.rank);check(m2.beta[1]+2*m2.beta[2],m1.beta[1])
 check(dot(x,m1.resid),0);check(m2.sse,m1.sse);check(m1.resid.reduce((a,b)=>a+b,0),0)
}
const fixed=nested([-2,-1,0,1,2],[1,0,2,2,5])
fixed.m1.resid.forEach((v,i)=>check(v,[1,-1,0,-1,1][i]))
check(fTail(7.5,1,3),.0714215381)
assert.equal(nested([1,1,1],[2,4,2]).F,null)
assert.equal(nested([1,2,3],[2,4,6]).F,null)
assert.equal(fit([[1,1],[1,2]],[1,2]).df,0)
assert.equal(fit([[1,1,4],[1,2,3]],[1,2]).rank,2)
for(const row of csv('d')){
 const r=row[0],q=anova(row.slice(1,1+4*r),r)
 ;['SSA','SSB','SSAB','SSE','TSS'].forEach((k,i)=>check(q[k],row[17+i]))
 check(q.SSA+q.SSB+q.SSAB+q.SSE,q.TSS)
}
check(anova([1,2,3,4],1).SSE,0)
console.log('A、D 各 31 组对照，另查退化、残差、秩和平方和')

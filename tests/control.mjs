import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {control,fit} from '../src/math.js'
const check=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' vs '+b)
const records=readFileSync(process.argv[2]+'/b.csv','utf8').trim().split(/\r?\n/).slice(1)
for(const line of records){
 const [a,c,bshort,bx,bz,aux,sse,se]=line.split(',').map(Number)
 const q=control(a,c)
 ;[q.short.beta[1],q.full.beta[1],q.full.beta[2],q.aux.beta[1],q.full.sse,q.full.se[1],q.partial.beta[0],q.short.beta[1]-q.full.beta[1]].forEach((x,i)=>check(x,[bshort,bx,bz,aux,sse,se,bx,bz*aux][i]))
 q.full.resid.forEach((x,i)=>check(x,q.partial.resid[i]))
}
assert.equal(control().full.df,1)
assert.equal(control(1,1,true).partial,null)
check(control(0,1).short.beta[1],2)
check(control(1,0).short.beta[1],2)
assert.equal(fit([[1,2,2],[1,3,3+1e-12],[1,4,4]],[2,3,6]).rank,2)
console.log('B',records.length,'组对照通过，另验秩退化和两条零效应路径')

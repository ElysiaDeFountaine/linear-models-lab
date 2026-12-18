// node tests/e.mjs <R-output-directory>
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {eData,eDiagnose} from '../src/e.js'
const near=(x,y)=>assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<1e-8*(1+Math.abs(y)),x+' vs '+y)
const data=readFileSync(process.argv[2]+'/e.csv','utf8').trim().split(/\r?\n/).slice(1)
const groups=new Map()
for(const s of data){
 const row=s.split(',').map(Number), key=row[0]+':'+row[1]
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(row)
}
assert.equal(groups.size,136)
for(const rows of groups.values()){
 const x=rows.map(z=>z[3]),y=rows.map(z=>z[4])
 if(rows[0][0]<=38){
  const sample=eData(x[12],y[12])
  x.forEach((v,i)=>{near(sample.x[i],v);near(sample.y[i],y[i])})
 }
 const m=eDiagnose(x,y,Boolean(rows[0][1]))
 const expected=rows.map(z=>z[12]).sort((a,b)=>a-b)
 const actual=m.quantile.slice().sort((a,b)=>a-b)
 for(const [i,row] of rows.entries()){
  assert.equal(row[2],i+1)
  const vector=[m.fitted[i],m.resid[i],m.hat[i],m.std[i],m.ext[i],m.cook[i],m.loo[i]]
  vector.forEach((v,k)=>near(v,row[k+5]))
  near(actual[i],expected[i])
  if(!m.std.some((r,j)=>j!==i&&Math.abs(r-m.std[i])<1e-9))near(m.quantile[i],row[12])
  near(m.press,row[13]);near(m.aic,row[14]);near(m.bic,row[15])
 }
}
const at=(a,b)=>{const {x,y}=eData(a,b);return eDiagnose(x,y)}
assert.ok(at().beta[1]<0)
near(at(7,4.5).cook[12],0)
near(at(7,4.5).beta[1],.5)
near(at(7,4.5).hat[12],at().hat[12])
near(at(0,6.5).hat[12],1/13)
const singular=eDiagnose([1,1,1,2],[1,2,3,4])
assert.equal(singular.loo[3],null)
assert.equal(singular.press,null)
assert.equal(singular.cook[3],null)
assert.equal(eDiagnose([1,1,1],[1,2,4]).rank,1)
assert.equal(eDiagnose([1,2,3],[3,5,7]).mse,null)
assert.equal(eDiagnose([1,2],[3,5]).aic,null)
console.log('E: 68 data sets, two models, '+data.length+' diagnostic rows and boundary cases passed')

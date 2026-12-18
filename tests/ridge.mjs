import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {penaltyData,pathpoint} from '../src/regular.js'
const rs=readFileSync(process.argv[2]+'/ridge.csv','utf8').trim().split(/\r?\n/).slice(1)
for(const line of rs){
 const [r,l,...truth]=line.split(',').map(Number)
 const sol=pathpoint(penaltyData(r),l)
 const got=[...sol.flatMap(x=>x.b),...sol.map(x=>x.valid)]
 got.forEach((x,i)=>assert.ok(Math.abs(x-truth[i])<1e-8))
}
console.log('E 岭与 Lasso',rs.length,'组解和验证误差对照通过')

import {Matrix, SVD} from 'ml-matrix'
import jStat from 'jstat'
export {jStat}
export const dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0)
export const mean=x=>x.reduce((a,b)=>a+b,0)/x.length
export const fmt=(x,k=3)=>x==null||!Number.isFinite(x)?'—':Math.abs(x)<1e-12?'0':Math.abs(x)<10**(-k)?x.toExponential(2):String(+x.toFixed(k))
export const fTail=(f,a,b)=>a>0&&b>0&&f>=0?jStat.ibeta(b/(b+a*f),b/2,a/2):null
export function fit(X,y){
  if(!y.length||X.length!==y.length||!X[0].length||!y.every(Number.isFinite)||X.some(r=>r.length!==X[0].length||!r.every(Number.isFinite)))throw Error('检查设计和响应的维数及数值')
  const n=X.length,p=X[0].length
  const sv=new SVD(new Matrix(X),{autoTranspose:true})
  const U=sv.leftSingularVectors,V=sv.rightSingularVectors,d=sv.diagonal
  const tol=1e-10*d[0],beta=Array(p).fill(0),fitted=Array(n).fill(0),hat=Array(n).fill(0),diag=Array(p).fill(0)
  let rank=0
  for(let k=0;k<d.length;k++)if(d[k]>tol){
    rank++
    const z=dot(U.getColumn(k),y)
    for(let i=0;i<n;i++){fitted[i]+=U.get(i,k)*z;hat[i]+=U.get(i,k)**2}
    for(let j=0;j<p;j++){beta[j]+=V.get(j,k)*z/d[k];diag[j]+=(V.get(j,k)/d[k])**2}
  }
  const resid=y.map((v,i)=>v-fitted[i]), df=n-rank
  const raw=dot(resid,resid), sse=raw<=1e-24*dot(y,y)?0:raw
  return {beta,resid,fitted,rank,df,sse,hat,tol,se:diag.map(t=>df>0&&rank===p&&sse>0?Math.sqrt(t*sse/df):null)}
}
export function control(a=1,c=1,lock=false){
 const z=[-1,-1,1,1],u=[-1,1,-1,1],v=[1,-1,-1,1]
 const x=z.map((t,i)=>lock?t:a*t+u[i]),y=x.map((t,i)=>2+2*t+c*z[i]+v[i])
 const rows=x.map(t=>[1,t]),W=z.map(t=>[1,t])
 const short=fit(rows,y), full=fit(rows.map((r,i)=>[...r,z[i]]),y)
 const aux=fit(rows,z), rx=fit(W,x).resid,ry=fit(W,y).resid
 const ok=full.rank===3,partial=ok?fit(rx.map(t=>[t]),ry):null
 return {z,x,y,short,full,aux,rx,ry,partial,ok}
}

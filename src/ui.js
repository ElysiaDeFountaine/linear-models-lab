export const $=(q,root=document)=>root.querySelector(q)
export function range(id,label,min,max,step,value){
 return '<div class="field"><label for="'+id+'">'+label+'</label><input aria-label="'+label+'数值" type="number" id="'+id+'N" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></div>'
}
export function bind(id,fn){
 const a=$('#'+id),b=$('#'+id+'N')
 a.oninput=()=>{b.value=a.value;fn(+a.value)}
 b.onchange=()=>{if(b.value!=='')a.value=b.value;b.value=a.value;fn(+a.value)}
 b.onkeydown=e=>{if(e.key==='Enter')b.blur()}
}
export function table(head,rows){
 return '<div class="scroll" tabindex="0"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((x,i)=>i?'<td>'+x+'</td>':'<th scope="row">'+x+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
export const metric=(name,val)=>'<div><span>'+name+'</span><b>'+val+'</b></div>'
export const eq=s=>'<div tabindex="0" class="eq">'+s+'</div>'
export const line=(x,y,a,b,color='#1a60c6',width=2,attrs='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+color+'" stroke-width="'+width+'" '+attrs+'/>'
export const txt=(x,y,s,attrs='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" '+attrs+'>'+s+'</text>'
export const svg=(w,h,s,label)=>'<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+label+'">'+s+'</svg>'

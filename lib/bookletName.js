import {supabase} from './supabaseClient'

export async function bookletName(row){
 const token=(await supabase.auth.getSession()).data.session?.access_token
 const response=await fetch('/api/booklet-name',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({userId:row.user_id})})
 if(!response.ok)throw Error()
 const gifts=await response.json()
 if(gifts.length===1)return gifts[0].recipient
 if(gifts.length>1){
   const options=gifts.map((g,i)=>[i+1,g.test?'Test':'Gift',g.date,g.recipient].join(' · '))
   const answer=window.prompt(['Select the gift number',...options].join('\n'))
   return gifts[Number(answer)-1]?.recipient
 }
 const valid=v=>typeof v==='string'&&v.trim()&&v.trim()!=='—'&&!v.includes('@')
 if(valid(row.first_name))return row.first_name.trim()
 if(valid(row.full_name))return row.full_name.trim().split(/\s+/)[0]
 return null
}

// Rasterize only personalized lines at print resolution for browser font fallback.
export function drawName(doc,text,x,y,width,size,color){
 const canvas=document.createElement('canvas')
 const ctx=canvas.getContext('2d')
 ctx.font='100px "Times New Roman", serif'
 const lines=[text]
 while(lines.some(line=>ctx.measureText(line).width*size/100>width*1.65)&&lines.length<4){
   const i=lines.findIndex(line=>ctx.measureText(line).width*size/100>width*1.65)
   const chars=Array.from(lines[i])
   const middle=Math.floor(chars.length/2)
   const gap=chars.reduce((best,c,j)=>c===' '&&Math.abs(j-middle)<Math.abs(best-middle)?j:best,0)
   const split=gap||middle
   lines.splice(i,1,chars.slice(0,split).join(''),chars.slice(split).join(''))
 }
 const scale=Math.min(size,100*width/Math.max(...lines.map(l=>ctx.measureText(l).width)),(size>20?64:32)/lines.length)
 const step=scale*1.25
 canvas.width=(width+6)*6
 canvas.height=Math.ceil((step*lines.length+6)*6)
 ctx.scale(6,6)
 ctx.font=scale+'px "Times New Roman", serif'
 ctx.fillStyle=color
 lines.forEach((l,i)=>ctx.fillText(l,3,3+scale+i*step,width))
 doc.addImage(canvas.toDataURL(),'PNG',x-3,y-scale-3-(size>20?(lines.length-1)*step:0),canvas.width/6,canvas.height/6)
 return (lines.length-1)*step
}

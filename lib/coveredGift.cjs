const {createHash}=require('node:crypto')
const digest=value=>createHash('sha256').update(value).digest('hex')
const covered='b141b21d4cbe847b4cb39f06556834d02a8cc64ea8f8370b5c7647e7d2d6c5ce'
const matches=key=>typeof key==='string'&&digest(key)===covered
const complete=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isInteger(x)&&x>=1&&x<=5)

async function handle(db,user,{action,key},bucket,id=covered){
 const read=async folder=>{
   const {data,error}=await bucket.list(folder,{search:id})
   if(error)throw error
   if(!data.some(x=>x.name===id))return null
   const file=await bucket.download(folder+'/'+id)
   if(!file.data)throw Error('Unavailable')
   return JSON.parse(await file.data.text())
 }
 const write=async folder=>{
   const record={user_id:user.id,created_at:new Date().toISOString(),type:'complimentary'}
   const {error}=await bucket.upload(folder+'/'+id,Buffer.from(JSON.stringify(record)),{upsert:false})
   if(error&&Number(error.statusCode)!==409)throw error
   return read(folder)
 }
 let claim=await read('claims')
 const valid=typeof key==='string'&&digest(key)===id
 if(!claim&&action==='claim'&&valid){
   if(!(await bucket.download('cards/'+id)).data)throw Error('Card missing')
   claim=await write('claims')
 }
 if(!claim)return valid?'available':'ordinary'
 if(claim.user_id!==user.id)return valid?'taken':'ordinary'
 if(await read('requests'))return 'requested'
 if(action!=='request')return 'claimed'
 const {data,error}=await db.from('results').select('bigfive_answers,basicneeds_answers').eq('user_id',user.id).maybeSingle()
 if(error)throw error
 if(!complete(data?.bigfive_answers,50)||!complete(data?.basicneeds_answers,35))return 'incomplete'
 if((await write('requests'))?.user_id!==user.id)throw Error('Unavailable')
 return 'requested'
}
module.exports={matches,handle}

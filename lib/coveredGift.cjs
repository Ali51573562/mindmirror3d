const {createHash}=require('node:crypto')
const digest=value=>createHash('sha256').update(value).digest('hex')
const covered='b141b21d4cbe847b4cb39f06556834d02a8cc64ea8f8370b5c7647e7d2d6c5ce'
const testId='89f625f24fdc1e2a72193c1d402777727630c2908d9a38f678a746a4b3e1a36e'
const ownerTrials=new Set([testId,'ce4b5c79e8e80acdde02cc39c2cb666fc3d1e9eca5f56301c4251a8996c28e87'])
ownerTrials.add('77385de4311e2002ca8b137298ac61e4b05acf26c8dcc163f7035f2522fb34de')
ownerTrials.add('630fed00add5155cc5a31230e8f67066e0fa72c4c3b24723851f8f960bb4c2d9')
ownerTrials.add('3e95a8ab09b1041d31c9955cd4cd4d8d1f4c257be59ac63ff5ce1f1de88bcf59')
const isTest=key=>typeof key==='string'&&ownerTrials.has(digest(key))
const realGifts=new Set([covered,'21a07cfd8765a4449b5372823e4096ca174282b6c1710966a628ab95c5a6ed4e'])
const matches=key=>isTest(key)||(typeof key==='string'&&realGifts.has(digest(key)))
const complete=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isInteger(x)&&x>=1&&x<=5)

async function handle(db,user,{action,key,address,confirmed},bucket,id=covered){
 const prefix=ownerTrials.has(id)?'owner-test/':''
 const read=async folder=>{
   folder=prefix+folder
   const {data,error}=await bucket.list(folder,{search:id})
   if(error)throw error
   if(!data.some(x=>x.name===id))return null
   const file=await bucket.download(folder+'/'+id)
   if(!file.data)throw Error('Unavailable')
   return JSON.parse(await file.data.text())
 }
 const write=async (folder,shipping)=>{
   const record={user_id:user.id,created_at:new Date().toISOString(),type:prefix?'test-only':'complimentary'}
   if(shipping)record.shipping_address=shipping
   const {error}=await bucket.upload(prefix+folder+'/'+id,Buffer.from(JSON.stringify(record)),{upsert:false})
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
 const shipping=require('./giftAddress.cjs').cleanAddress(address)
 if(!shipping||confirmed!==true)return 'invalid'
 if((await write('requests',shipping))?.user_id!==user.id)throw Error('Unavailable')
 return 'requested'
}
async function resolveGift(db,user,body,bucket){
 const test=isTest(body.key)
 if(test){
   const state=await handle(db,user,body,bucket,digest(body.key))
   return {state,test:true}
 }
 if(body.key&&!matches(body.key))return {state:'ordinary'}
 if(body.key)return {state:await handle(db,user,body,bucket,digest(body.key))}
 // Resume only the account's unique claim. Never guess between two gifts.
 const ids=Array.from(realGifts)
 const states=await Promise.all(ids.map(id=>handle(db,user,{action:'status'},bucket,id)))
 const owned=ids.filter((id,i)=>states[i]!=='ordinary')
 if(!owned.length)return {state:'ordinary'}
 if(owned.length>1)return {state:'choose'}
 return {state:await handle(db,user,body,bucket,owned[0])}
}
module.exports={matches,handle,resolveGift,covered,ownerTrials,realGifts}

import {analyticsDatabase} from '../../lib/analyticsServer'
import {realGifts,ownerTrials} from '../../lib/coveredGift.cjs'

export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST')return res.status(405).end()
 try{
   const db=analyticsDatabase()
   const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
   const admin=token&&(await db.auth.getUser(token)).data.user
   if(!admin?.email_confirmed_at||admin.email?.toLowerCase()!=='ali51573562@gmail.com')return res.status(403).end()
   const id=req.body?.userId
   if(typeof id!=='string'||!id)return res.status(400).end()
   const bucket=db.storage.from('private-gift-cards')
   const read=async path=>{
     const {data,error}=await bucket.download(path)
     if(error)throw error
     return JSON.parse(await data.text())
   }
   const groups=await Promise.all(['','owner-test/'].map(async prefix=>{
     const folder=prefix+'claims'
     const {data,error}=await bucket.list(folder)
     if(error)throw error
     return Promise.all(data.filter(x=>prefix?ownerTrials.has(x.name):realGifts.has(x.name)).map(async ({name})=>{
       const claim=await read(folder+'/'+name)
       if(claim.user_id!==id)return null
       const recipient=await read('booklet-names/'+name)
       if(typeof recipient!=='string'||!recipient.trim()||recipient.includes('@'))throw Error()
       return {recipient,test:!!prefix,date:claim.created_at}
     }))
   }))
   return res.json(groups.flat().filter(Boolean))
 }catch{return res.status(503).end()}
}

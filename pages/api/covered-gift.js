import {analyticsDatabase} from '../../lib/analyticsServer'
import {handle} from '../../lib/coveredGift.cjs'

export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST')return res.status(405).end()
 try{
   const db=analyticsDatabase()
   const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
   const user=token&&(await db.auth.getUser(token)).data.user
   if(!user||req.body?.account!==user.id)return res.status(403).end()
   if(['claim','request'].includes(req.body.action)&&!user.email_confirmed_at)return res.status(403).end()
   const state=await handle(db,user,req.body,db.storage.from('private-gift-cards'))
   return res.json({state})
 }catch{return res.status(503).end()}
}

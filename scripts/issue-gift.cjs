const {randomBytes,createHash}=require('node:crypto')
const fs=require('node:fs')
require('@next/env').loadEnvConfig(process.cwd(),true)
async function issue(){
 const preview=process.argv[2]==='--preview'
 const origin=new URL(process.argv[3]||'http://localhost:3071')
 if(!preview && origin.protocol!=='https:') throw Error('Supply HTTPS origin')
 const key=randomBytes(32).toString('hex')
 const setup_hash=createHash('sha256').update(key).digest('hex')
 if(preview){
   fs.mkdirSync('.next/gift-preview',{recursive:true})
   fs.writeFileSync('.next/gift-preview/'+setup_hash,'',{flag:'wx'})
 }else{
   const db=require('@supabase/supabase-js').createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY)
   if(origin.origin!=='https://mindmirror3d.com')throw Error('Unexpected host')
   const {error}=await db.storage.from('private-gift-cards').upload('issued/'+setup_hash,Buffer.from('issued'))
   if(error)throw Error('Could not issue link')
 }
 console.log(origin.origin+'/gift-card#setup='+key)
}
issue()

import {createHash,createCipheriv,createDecipheriv,randomBytes} from 'node:crypto'
import fs from 'node:fs'
import {matches} from '../../lib/coveredGift.cjs'
import {createClient} from '@supabase/supabase-js'

const hash = value => createHash('sha256').update(value).digest('hex')
const reader = key => hash('gift-reader:'+key)
export const config={api:{bodyParser:{sizeLimit:'8kb'}}}

async function lookup(setup,key,card){
  const id=hash(key)
  if(process.env.NODE_ENV==='development'){
    const dir='.next/gift-preview/'
    const base=dir+(setup?id:hash('lookup:'+key))
    if(!fs.existsSync(base))return null
    const file=dir+(setup?id:fs.readFileSync(base,'utf8'))+'.json'
    if(card&&!fs.existsSync(file)){
      fs.writeFileSync(file,JSON.stringify(card),{flag:'wx'})
    }
    if(!fs.existsSync(file))return setup?{card:null}:null
    if(setup)fs.writeFileSync(dir+hash('lookup:'+reader(key)),id)
    return {card:JSON.parse(fs.readFileSync(file,'utf8'))}
  }
  const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY)
  const bucket=db.storage.from('private-gift-cards')
  if(setup){
    const issued=await bucket.download('issued/'+id)
    if(!issued.data)return null
  }
  const token=setup?reader(key):key
  const path='cards/'+hash(token)
  const secret=Buffer.from(token,'hex')
  if(card){
    const iv=randomBytes(12)
    const cipher=createCipheriv('aes-256-gcm',secret,iv)
    const bytes=Buffer.concat([iv,cipher.update(JSON.stringify(card)),cipher.final(),cipher.getAuthTag()])
    const {error}=await bucket.upload(path,bytes,{upsert:false,contentType:'application/octet-stream'})
    if(!error)return {card}
    // A retry must return the original card, never overwrite it.
  }
  const {data}=await bucket.download(path)
  if(!data){
    if(card)throw Error('Save failed')
    return setup?{card:null}:null
  }
  const bytes=Buffer.from(await data.arrayBuffer())
  const decipher=createDecipheriv('aes-256-gcm',secret,bytes.subarray(0,12))
  decipher.setAuthTag(bytes.subarray(-16))
  return {card:JSON.parse(Buffer.concat([decipher.update(bytes.subarray(12,-16)),decipher.final()]).toString())}
}

export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  if(req.method!=='POST')return res.status(405).end()
  const {mode,key,save}=req.body||{}
  const setup=mode==='setup'
  if((!setup&&mode!=='read')||typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key))return res.status(400).end()
  let card
  if(save!==undefined){
    if(!setup)return res.status(403).end()
    card={}
    for(const field of ['from','to','note']){
      const v=save?.[field]
      if(typeof v!=='string'||!v.trim()||v.length>(field==='note'?500:60))return res.status(400).end()
      card[field]=v.trim()
    }
  }
  try{
    const row=await lookup(setup,key,card)
    if(!row)return res.status(404).end()
    const token=setup?reader(key):key
    if(process.env.NODE_ENV==='production'&&row.card&&matches(token)){
      const bucket=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY).storage.from('private-gift-cards')
      const path='booklet-names/'+hash(token)
      const {error}=await bucket.upload(path,Buffer.from(JSON.stringify(row.card.to)),{upsert:false})
      if(error&&Number(error.statusCode)!==409&&!(await bucket.download(path)).data)throw error
    }
    return res.json({card:row.card,covered:matches(setup?reader(key):key),share:setup&&row.card?reader(key):undefined})
  }catch{return res.status(503).end()}
}

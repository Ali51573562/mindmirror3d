const {handle}=require('../lib/coveredGift.cjs')
const assert=require('node:assert/strict')
const crypto=require('node:crypto')
const key=crypto.randomUUID()
const id=crypto.createHash('sha256').update(key).digest('hex')
const files=new Map([['cards/'+id,new Blob(['test'])]])
const bucket={
 list:async folder=>({data:files.has(folder+'/'+id)?[{name:id}]:[]}),
 download:async path=>({data:files.get(path)}),
 upload:async(path,body)=>{
   if(files.has(path))return {error:{statusCode:409}}
   files.set(path,new Blob([body]))
   return {}
 }
}
let data={}
const db={from:()=>db,select:()=>db,eq:()=>db,maybeSingle:async()=>({data})}
const run=(user,action,key)=>handle(db,{id:user},{action,key},bucket,id)
;(async()=>{
 assert.equal(await run('a','claim','invalid'),'ordinary')
 assert.equal(await run('a','status',key),'available')
 const states=await Promise.all(['a','b'].map(u=>run(u,'claim',key)))
 assert.deepEqual(states,['claimed','taken'])
 assert.equal(await run('a','status'),'claimed')
 assert.equal(await run('b','request'),'ordinary')
 assert.equal(await run('a','request'),'incomplete')
 data={bigfive_answers:Array(50).fill(2),basicneeds_answers:Array(35).fill(3)}
 await Promise.all([1,2].map(async()=>assert.equal(await run('a','request'),'requested')))
 assert.equal(files.size,3)
 assert.equal(await run('a','status'),'requested')
 console.log('Gift checks passed')
})()

import {useEffect,useState,useCallback} from 'react'
import {supabase} from '../lib/supabaseClient'
import GiftAddress from './GiftAddress'

export default function GiftStep({user,ready,children}){
 const [state,set]=useState('checking')
 const [test,setTest]=useState(false)
 const run=useCallback(async (action,address)=>{
   if(!user)return
   set('checking')
   try{
     let key
     try{key=sessionStorage.getItem('pendingGift')}catch{}
     if(action==='request'&&test&&!key)throw Error()
     const token=(await supabase.auth.getSession()).data.session?.access_token
     const response=await fetch('/api/covered-gift',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,key,account:user.id,address,confirmed:!!address})})
     if(!response.ok)throw Error()
     const result=await response.json()
     setTest(!!result.test)
     if(['claimed','requested'].includes(result.state)&&!result.test)sessionStorage.removeItem('pendingGift')
     set(result.state)
   }catch{set('error')}
 },[user,test])
 useEffect(()=>{run('status')},[run])
 if(state==='ordinary')return children
 const button=(label,action)=><button className="mt-3 rounded-lg bg-stone-800 text-white p-3" onClick={()=>run(action)}>{label}</button>
 if(state==='checking')return <p>Checking account…</p>
 if(state==='error')return <div>Could not check your account. Confirm your email and sign in again if needed. {button('Retry','status')}</div>
 if(state==='taken')return <div>This gift belongs to another account. Sign in with the account that claimed it. <button onClick={()=>{sessionStorage.removeItem('pendingGift');run('status')}}>Dismiss</button></div>
 return <div ref={node=>{if(node&&state==='available')node.scrollIntoView({block:'center'})}} className="mt-3 text-sm text-stone-700" role="status">
 <strong>Complimentary gift</strong>
 {test&&<p>Owner test only. No order or delivery.</p>}
 {test&&state==='requested'?<p>Test gift request received. No fulfillment will occur.</p>:<>
 {state==='available'?<>
 <p>Claim your sculpture and guidebook for {user.email}? This permanently links the gift to this account. If this is the wrong account, log out first.</p>
 {button('Claim My Gift','claim')}
 </>:state==='requested'?<p>Gift request received. MindMirror3D will arrange delivery with you by email.</p>:<>
 {!ready&&<p>Complete both tests, then return here to confirm your shipping address.</p>}
 {state==='invalid'&&<p>Please check your address and confirm again.</p>}
 {ready&&<GiftAddress submit={address=>run('request',address)}/>}
 {state==='incomplete'&&<p>Both completed tests must be saved first.</p>}
 </>}
 </>}
 </div>
}

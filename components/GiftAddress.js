import {useState} from 'react'
import {states,cleanAddress} from '../lib/giftAddress.cjs'

export default function GiftAddress({submit}){
 const [address,set]=useState({})
 const [review,show]=useState(false)
 const [error,warn]=useState(false)
 const button='mt-3 rounded-lg bg-stone-800 text-white p-3 w-full'
 const input='block w-full min-w-0 rounded border border-stone-400 p-2 text-base'
 if(review)return <div className="mt-3 break-words">
   <strong>Confirm your shipping address</strong>
   <p>{address.name}<br/>{address.line1}<br/>{address.line2&&<>{address.line2}<br/></>}{address.city}, {address.state} {address.postal_code}<br/>United States</p>
   <button className="underline py-2" onClick={()=>show(false)}>Edit address</button>
   <button className={button} onClick={()=>submit(address)}>Request My Gift</button>
 </div>
 return <form className="mt-3" onSubmit={e=>{
   e.preventDefault()
   const next=cleanAddress({...Object.fromEntries(new FormData(e.currentTarget)),country:'US'})
   if(!next)return warn(true)
   set(next);show(true);warn(false)
 }}>
 <strong>Shipping address · United States</strong>
 {[['name','Full name','name'],['line1','Street address','address-line1'],['line2','Apt or suite (optional)','address-line2'],['city','City','address-level2'],['state','State','address-level1'],['postal_code','ZIP code','postal-code']].map(([name,label,auto])=>
 <label className="block mt-2" key={name}>{label}
 {name==='state'?<select className={input} name={name} defaultValue={address.state||''} required autoComplete={auto}><option value="">Choose state</option>{states.map(s=><option key={s}>{s}</option>)}</select>:
 <input className={input} name={name} autoComplete={auto} required={name!=='line2'} defaultValue={address[name]} maxLength={100}/>}</label>)}
 {error&&<p role="alert">Check all fields and enter a ZIP like 12345 or 12345-6789.</p>}
 <button className={button}>Review Address</button>
 </form>
}

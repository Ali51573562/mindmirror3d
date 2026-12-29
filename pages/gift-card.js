import Head from 'next/head'
import Link from 'next/link'
import {useEffect,useState} from 'react'
import {Gift, Copy, ArrowRight} from 'lucide-react'
import s from '../styles/GiftCard.module.css'

export default function GiftCard(){
 const [data,setData]=useState(null)
 const [status,setStatus]=useState('')
 const [busy,setBusy]=useState(false)
 async function load(save){
   const [mode,key]=location.hash.slice(1).split('=')
   setBusy(true)
   try{
     const response=await fetch('/api/gift-card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,key,save})})
     if(!response.ok)throw Error(response.status===503?'Please try again in a moment.':'Check your link and open it again.')
     const result=await response.json()
     setData({...result,url:result.share?location.origin+'/gift-card#read='+result.share:null})
     setStatus('')
   }catch(e){setStatus(e.message)}
   finally{setBusy(false)}
 }
 useEffect(()=>{
   load()
   const reload=()=>location.reload()
   window.addEventListener('hashchange',reload)
   return ()=>window.removeEventListener('hashchange',reload)
 },[])
 const card=data?.card
 return <main className={s.page}>
 <Head><title>A gift from MindMirror3D</title><meta name="robots" content="noindex,nofollow"/><meta name="referrer" content="no-referrer"/></Head>
 <div className={s.brand}>MindMirror<span>3D</span></div>
 <article className={s.paper}>
 <Gift size={34} strokeWidth={1.3} color="#895735"/>
 {data?.covered&&card&&!data.url&&<div>
   <p>Your personalized sculpture and guidebook are a gift from {card.from?.trim() || 'someone special'}.</p>
   <p>Everything is taken care of. All that&apos;s left is to discover what makes you, you.</p>
 </div>}
 <small>{!data?'Private invitation':!card?'Personalize your gift':data.url?'Your gift is ready':'A gift for you'}</small>
 {!data?<p>{status||'Opening your invitation…'}</p>:!card?
 <form onSubmit={e=>{e.preventDefault();load(Object.fromEntries(new FormData(e.currentTarget)))}}>
 {data.covered?<>
 <h1>Thank you for your order!</h1>
 <p>Let&apos;s make your gift personal. Add a message below, and we&apos;ll create a private gift link for you to share.</p>
 </>:<>
 <h1>Make it personal</h1>
 <p>Write a note to accompany their MindMirror sculpture and guidebook.</p>
 </>}
 <label>Your name<input required name="from" maxLength={60}/></label>
 <label>Their name<input required name="to" maxLength={60}/></label>
 <label>Your note<textarea required name="note" rows={4} maxLength={500} placeholder="What made you think of them?"/></label>
 <p>Check the details before saving. Your card is final once created.</p>
 <button disabled={busy}>Create My Gift <ArrowRight size={18}/></button>
 </form>:<>
 <h1>For <em>{card.to}</em></h1>
 <blockquote>{card.note}</blockquote>
 <strong>From {card.from}</strong>
 <hr/>
 {data.url?<p>Your message is saved. Copy the private gift link below and send it to {card.to}.</p>:
 <p>Your personality will guide the design of a sculpture made for you, with a guidebook that explains its symbols.</p>}
 {data.url?<>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(data.url);setStatus('Gift link copied.')}catch{setStatus('Select and copy the link below.')}}}>Copy Gift Link <Copy size={18}/></button>
 <input aria-label="Recipient link" readOnly value={data.url} onFocus={e=>e.target.select()}/>
 <p>Share only with {card.to}. Anyone with this link can read the note.</p>
 </>:data.covered?<><Link href="/profile" onClick={e=>{
   try{sessionStorage.setItem('pendingGift',location.hash.slice(6))}
   catch{e.preventDefault();setStatus('Enable browser storage to continue.')}
 }}>Start My Personality Test <ArrowRight size={18}/></Link><p>Sign in and confirm the account you want to use for this gift.</p></>:<><Link href="/test-bigfive">Start My Personality Test <ArrowRight size={18}/></Link><p>Sign in if prompted, then choose the Big Five test.</p></>}
 </>}
 {data&&<div role="status">{status}</div>}
 </article></main>
}

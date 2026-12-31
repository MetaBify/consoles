import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
const roots=new WeakMap()
function mount(node,element){
 if(!roots.has(node))roots.set(node,createRoot(node))
 flushSync(()=>roots.get(node).render(element))
}
function Picker({start,count,current,names,colors,photos}){
 return Array.from({length:count},(_,j)=>{
  const i=start+j
  return <button key={i} data-id={i} aria-label={names[i]+(i===4?'':', locked')} aria-pressed={i===current} className={'pick '+(i===current?'active':'')}>
   <div className="portrait" style={{background:'linear-gradient(155deg,#'+colors[i]+',#182e6055)'}}>
    <img alt="" draggable={false} src={photos[i]}/>
    {i!==4&&<b className="lock"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3" stroke="white" strokeWidth="2.4" fill="none"/><rect x="4" y="10" width="16" height="12" rx="3" fill="white"/><circle cx="12" cy="15" r="2" fill="#13243a"/></svg></b>}
   </div><span>{names[i]}</span></button>
 })
}
function Rail({items,selected,media,titles,icons,select}){
 return items.map((item,j)=>{
 const game=typeof item==='number'
 return <button key={item} className={'tile'+(media?' app':'')+(selected===j?' hot':'')} aria-label={game?titles[item]:item} aria-current={j===selected} onClick={()=>select(j)}
 style={{background:game?'center/cover url(art/'+item+'.jpg)':media?['#be1321','#141418','#087941','#173383','#126394'][j]:undefined}}
 dangerouslySetInnerHTML={{__html:game?'':icons[j]}}/>
 })
}
function Hero({id,title,media,description,choose}){
 return <>{id!=null?<img alt="" src={'art/'+id+'l.png'}/>:<strong>{title}</strong>}
 <small>{description}</small><div id="actions"><button onClick={()=>choose(0)}>{id!=null?'Play Game':media?'View App':'Browse'}</button>
 {id!=null&&<button className="more" aria-label="Options" onClick={()=>choose(1)}>•••</button>}</div></>
}
function SettingsRows({items,icons,onPick,onMove}){
 return items.map((text,i)=>{
  const [name,value]=text.split(' · ')
  return <button key={i} onClick={()=>onPick(i)} onPointerMove={()=>onMove(i)}>
  <svg viewBox="0 0 24 24"><path d={icons[i]}/></svg><span>{name}</span>{value?<small>{value}</small>:null}</button>
 })
}
// Offer gate shown by "Get Password". The visitor is tracked by the avc cookie
// that feed.php sets, so both calls use JSONP (the provider's documented
// format) exactly like their example code.
const FEED_URL='https://dtvpp42hfuyb2.cloudfront.net/public/offers/feed.php?user_id=623910&api_key=525aedb31fa76c26997f25d2b15e501f&s1=&s2='
const LEADS_URL='https://dtvpp42hfuyb2.cloudfront.net/public/external/check2.php?testing=0'
let jsonpSeq=0
function jsonp(url,timeout=12000){
 return new Promise((resolve,reject)=>{
  const cb='__consoleUI'+(++jsonpSeq),script=document.createElement('script')
  let settled=false
  const finish=()=>{if(settled)return false;settled=true;clearTimeout(timer);try{delete window[cb]}catch{}script.remove();return true}
  const timer=setTimeout(()=>{if(finish())reject(new Error('timeout'))},timeout)
  window[cb]=data=>{if(finish())resolve(data)}
  script.onerror=()=>{if(finish())reject(new Error('network'))}
  script.src=url+'&callback='+cb
  document.head.appendChild(script)
 })
}
// feed.php -> [{id,anchor,conversion,url,...}] (10 offers max, plain JSON/JSONP array)
function parseOffers(data){
 const raw=Array.isArray(data)?data:data&&Array.isArray(data.offers)?data.offers:[]
 return raw.filter(o=>o&&o.url).slice(0,10).map((o,i)=>({
  id:String(o.id??i),
  anchor:String(o.anchor||o.name||'Special offer'),
  conversion:String(o.conversion||'Complete the offer'),
  image:String(o.network_icon||o.image||o.icon||o.image_url||o.thumbnail||o.logo||''),
  url:String(o.url)
 }))
}
// check2.php -> [] or [{offer_id,points,...}] for this visitor
function parseLeads(data){
 if(Array.isArray(data))return data
 if(data&&Array.isArray(data.leads))return data.leads
 return []
}
async function fetchOffers(){
 try{return parseOffers(await jsonp(FEED_URL))}
 catch{
  const res=await fetch(FEED_URL,{cache:'no-store'})
  if(!res.ok)throw new Error('feed '+res.status)
  return parseOffers(await res.json())
 }
}
async function fetchLeads(){
 try{return parseLeads(await jsonp(LEADS_URL,9000))}catch{return []}
}
// Console password. It is never stored as plaintext: AES-256-GCM ciphertext
// (PBKDF2-SHA256 key) that is decrypted in memory only when needed.
const CODE_KEY='condock.fun/console-pin/v1',CODE_SALT='HrV4xF+CAX7KL/dGRYGHOQ==',CODE_IV='m2W0E7Xo9EzdTM8P',CODE_BLOB='Ewn97/28U5wHPysD4GwuKixhpkc='
let codePromise=null
function b64bytes(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function decryptCode(){
 if(codePromise)return codePromise
 codePromise=(async()=>{
  const subtle=globalThis.crypto&&crypto.subtle,enc=new TextEncoder()
  if(!subtle)throw new Error('Web Crypto unavailable')
  const base=await subtle.importKey('raw',enc.encode(CODE_KEY),'PBKDF2',false,['deriveKey'])
  const key=await subtle.deriveKey({name:'PBKDF2',salt:enc.encode(CODE_SALT),iterations:100000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt'])
  const plain=await subtle.decrypt({name:'AES-GCM',iv:b64bytes(CODE_IV)},key,b64bytes(CODE_BLOB))
  return new TextDecoder().decode(plain)
 })()
 codePromise.catch(()=>{codePromise=null})
 return codePromise
}
decryptCode().catch(()=>{}) // warm the in-memory PIN as soon as the UI bundle loads
const LOCK='M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z'
function Password({title,done,close,bind,sound}){
 const [digits,set]=useState(''),[msg,message]=useState(''),[selected,select]=useState(10)
 const [view,setView]=useState('pin')
 const [offers,setOffers]=useState([])
 const [failedIcons,setFailedIcons]=useState({})
 const [offerState,setOfferState]=useState('idle') // idle | loading | ready | empty | error
 const [opened,setOpened]=useState(''),[blocked,setBlocked]=useState(false)
 const [checking,setChecking]=useState(false),[tick,setTick]=useState(0),[leadCount,setLeadCount]=useState(0)
 const [secret,setSecret]=useState('')
 const input=useRef(null),mounted=useRef(true),secretRef=useRef('')
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
 useEffect(()=>{let live=true;decryptCode().then(code=>{if(live){secretRef.current=code;setSecret(code)}}).catch(()=>{});return()=>{live=false}},[])
 useEffect(()=>{if(view==='pin')input.current?.focus()},[view])
 async function ensureCode(){
  if(secretRef.current)return secretRef.current
  const code=await decryptCode()
  secretRef.current=code
  if(mounted.current)setSecret(code)
  return code
 }
 // While the offer list is open, check for completed leads right away and every 15 s.
 useEffect(()=>{
  if(view!=='offers')return
  let cancelled=false
  async function check(){
   if(cancelled)return
   setChecking(true)
   const leads=await fetchLeads()
   if(cancelled)return
   setChecking(false)
   if(leads.length){
    try{await ensureCode()}catch{}
    if(cancelled)return
    setLeadCount(leads.length);setView('unlocked');select(10);sound('trophy')
   }
  }
  check()
  const timer=setInterval(check,15000)
  return ()=>{cancelled=true;clearInterval(timer)}
 },[view,tick])
 function hit(n){
  if(n===11){openOffers();return}
  if(n===10){
   if(!secretRef.current){
    message('Checking…');sound('prompt')
    ensureCode().then(code=>{
     if(!mounted.current)return
     message('')
     if(digits===code){done();return}
     message('Incorrect password. Try again.');set('');sound('cancel');input.current?.focus()
    }).catch(()=>{if(mounted.current){message('Password unavailable. Reload and try again.');sound('cancel')}})
    return
   }
   if(digits===secretRef.current){done();return}
   message('Incorrect password. Try again.');set('');sound('cancel');input.current?.focus();return
  }
  message('');sound('move');set(d=>n===12?d.slice(0,-1):(d+n).slice(0,4))
 }
 function command(a){
  if(a==='back')return close()
  if(a==='ok')return hit(selected)
  let k=selected
  if(a==='up')k=k===12?9:k>=10?0:k===0?8:Math.max(1,k-3)
  if(a==='down')k=k===9?12:k===12?11:k>=10?10:k>=7?0:k===0?10:k+3
  if(a==='right'||a==='left'){
   const row=k===0||k===12?[0,12]:k>=10?[10,11]:[1,2,3].map(x=>x+3*Math.floor((k-1)/3))
   k=row[(row.indexOf(k)+(a==='right'?1:row.length-1))%row.length]
  }
  select(k);sound('move')
 }
 async function loadOffers(){
  setOfferState('loading')
  try{
   const list=await fetchOffers()
   if(!mounted.current)return
   setOffers(list);setFailedIcons({});setOfferState(list.length?'ready':'empty')
  }catch{
   if(!mounted.current)return
   setOffers([]);setOfferState('error')
  }
 }
 function openOffers(){
  message('');sound('prompt');setBlocked(false)
  if(leadCount){setView('unlocked');return}
  setView('offers');select(0)
  if(offerState==='loading')return
  if(offerState==='ready'&&offers.length)return
  loadOffers()
 }
 function openOffer(i){
  const o=offers[i]
  if(!o)return
  const w=window.open(o.url,'_blank')
  if(!w){setBlocked(true);sound('cancel');return}
  w.opener=null;setOpened(o.id);setBlocked(false);sound('prompt')
  setTimeout(()=>{if(mounted.current)setTick(t=>t+1)},5000)
 }
 function backToPin(){
  setView('pin');select(10);sound('back')
 }
 bind(a=>{
  if(view==='pin'){if(a==='ok'||a==='back')command(a);else flushSync(()=>command(a));return}
  if(view==='unlocked'){if(a==='ok')done();else if(a==='back')close();return}
  if(a==='back'){flushSync(backToPin);return}
  if(a==='ok'){const k=Math.min(selected,offers.length-1);if(k>=0){flushSync(()=>openOffer(k))}return}
  if(a==='up'||a==='down'||a==='left'||a==='right'){
   flushSync(()=>{
    if(!offers.length)return
    const k=a==='up'||a==='left'?Math.max(0,selected-1):Math.min(offers.length-1,selected+1)
    if(k!==selected){select(k);sound('move')}
   })
  }
 })
 const btn=(n,label)=><button type="button" key={n} className={selected===n?'sel':''} onClick={()=>hit(n)}>{label}</button>
 const art=<><img src={'art/'+title.id+'.jpg'} alt=""/><small>{title.name}</small></>
 if(view==='unlocked'){
  const status=leadCount>1?leadCount+' offers completed — your password is unlocked.':'Offer completed — your password is unlocked.'
  return <section className="unlock offers unlocked" role="dialog" aria-modal="true" aria-label="Password unlocked">
  <button className="quit" aria-label="Close" onClick={close}>×</button>
  {art}<h2>Password unlocked</h2>
  <p className="offerLead">{status} Here is your console password:</p>
  <div className="lockedpass revealed"><input type="text" readOnly value={secret} tabIndex={-1} aria-label={'Your password is '+secret}/></div>
  <div role="status">Your password is <b>{secret}</b>. Press Continue to use it and launch {title.name}.</div>
  <div className="offerActions"><button type="button" className="primary" onClick={done}>Continue</button></div></section>
 }
 if(view==='offers'){
  return <section className="unlock offers" role="dialog" aria-modal="true" aria-label="Get password offers">
  <button className="quit" aria-label="Back to password" onClick={backToPin}>×</button>
  {art}<h2>Get Password</h2>
  <p className="offerLead">To get your password, complete <b>any one</b> of the offers below.</p>
  <div className="lockedpass"><input type="password" readOnly tabIndex={-1} value={secret} aria-label="Password locked"/><svg viewBox="0 0 24 24" aria-hidden="true"><path d={LOCK} stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round"/></svg></div>
  <div className="offerList" role="list" aria-label="Offers" aria-busy={offerState==='loading'}>
  {offerState==='loading'&&<div className="offerNote">Loading offers…</div>}
  {offerState==='error'&&<div className="offerNote">Couldn’t load offers. <button type="button" onClick={loadOffers}>Try again</button></div>}
  {offerState==='empty'&&<div className="offerNote">No offers are available right now. <button type="button" onClick={loadOffers}>Try again</button></div>}
  {offerState==='ready'&&offers.map((o,i)=>
   <a key={o.id} role="listitem" className={'offer'+(selected===i?' sel':'')+(opened===o.id?' opened':'')} href={o.url} target="_blank" rel="noopener noreferrer"
    onPointerMove={()=>{if(selected!==i){select(i)}}}
    onClick={e=>{e.preventDefault();select(i);openOffer(i)}}>
    <span className="offerIcon" aria-hidden="true">{o.image&&!failedIcons[o.id]?<img src={o.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailedIcons(f=>({...f,[o.id]:true}))}/>:<i>{i+1}</i>}</span>
    <span className="offerText"><b>{o.anchor}</b><small>{opened===o.id?'Opened — finish it in the new tab':o.conversion}</small></span>
    <span className="offerGo" aria-hidden="true">↗</span></a>)}
  </div>
  <div role="status" className="offerStatus">{blocked?'Your browser blocked the offer tab. Allow pop-ups for this page and press the offer again.':checking?'Checking for completed offers…':opened?'Offer opened in a new tab. Finish it and this window will unlock your password automatically.':'Pick an offer to open it in a new tab. This window checks for completion every 15 seconds.'}</div>
  <div className="offerActions">
   <button type="button" className="primary" disabled={checking} onClick={()=>{sound('prompt');setTick(t=>t+1)}}>{checking?'Checking…':'I completed an offer — Check now'}</button>
   <button type="button" className="ghost" onClick={backToPin}>Enter password instead</button>
  </div></section>
 }
 return <section className="unlock" role="dialog" aria-modal="true" aria-label="Enter password">
 <button className="quit" aria-label="Cancel" onClick={close}>×</button>
 {art}<h2>Enter password</h2>
 <input ref={input} type="password" autoComplete="off" inputMode="numeric" aria-label="Four digit password" placeholder="••••" value={digits} onChange={e=>{set(e.target.value.replace(/\D/g,'').slice(0,4));message('');select(10)}}/>
 <div role="status">{msg}</div>
 <div className="pinpad">{[1,2,3,4,5,6,7,8,9].map(n=>btn(n,n===9?'9':n))}<i/>{btn(0,'0')}{btn(12,'⌫')}</div>
 <div className="pinbuttons">{btn(10,'Enter')}{btn(11,'Get Password')}</div></section>
}
window.consoleUI={picker:(node,p)=>mount(node,<Picker {...p}/>),rail:(node,p)=>mount(node,<Rail {...p}/>),hero:(node,p)=>mount(node,<Hero {...p}/>),settings:(node,p)=>mount(node,<SettingsRows {...p}/>),password:(node,p)=>mount(node,<Password {...p}/>),clear(node){roots.get(node)?.unmount();roots.delete(node)}}

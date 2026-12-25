const $=id=>document.getElementById(id),G=Game
let world,p,tab='Bag',target,deadline=Date.now()+5000,online=location.search==='?shared',key=sessionStorage.maikaKey||(sessionStorage.maikaKey=crypto.randomUUID()),busy=false
const btn=(a,i,label,cls='')=>'<button class="'+cls+'" data-a="'+a+'" data-i="'+i+'">'+label+'</button>'
function paint(){
 let s=G.stats(p),t=world.tiles[p.k],d=G.depth(p.k)
 draw(world,p)
 $('mode').textContent=cloud?'Online · Ranger '+Math.abs(p.id):online?'Shared · Ranger '+p.id:'Solo playtest'
 $('zone').textContent=['Greenreach','Foxglove Woods','Mossbank','The Hollow','World Core'][d]
 $('coord').textContent=String.fromCharCode(65+p.k%9)+(1+Math.floor(p.k/9))+' · '+(d?'Danger '+d:'Safe')
 $('stats').innerHTML='<div class=row><b>HP</b>'+p.h+' / '+s.hp+'</div><progress value='+p.h+' max='+s.hp+'></progress><div class=row>Mana · +'+s.wis/10+' per turn<span>'+p.m+' / '+s.wis+'</span></div><progress id=mana value='+p.m+' max='+s.wis+'></progress><div class=row><span>Power '+s.pow+'</span><span>Dex '+s.dex+'</span><span>Armor '+s.arm+'</span></div>'
 if(p.stun)$('stats').innerHTML+='<b>Stunned · 1 move</b>'
 let choices=t.m.map(x=>[x.id,x.name+' · '+x.h+' HP'+(x.stun?' · Stunned':'')]).concat(Object.values(world.players).filter(o=>d&&o.h&&o.id!==p.id&&o.k===p.k).map(o=>[o.id,'Ranger '+o.id+' · '+o.h+' HP'+(o.stun?' · Stunned':'')]))
 if(!choices.some(x=>x[0]===target))target=choices[0]?.[0]
 $('targets').innerHTML=choices.map(([i,n])=>btn('target',i,n,i===target?'active':'')).join('')
 $('title').textContent=!p.h?'You fell':choices.length?'Choose a target':'Explore'
 $('actions').innerHTML=!p.h?btn('reset',0,'New run'):((choices.length?btn('hit',target,'Punch · 2')+(p.eq[0]===0?btn('skill',target,'Slash · 5'):'')+btn('parry',target,'Parry · '+p.m+' at risk')+btn('run',0,'Run · 10 mana · '+Math.round(G.runOdds(world,p))+'%'):'')+(t.loot.length?btn('loot',0,'Loot ('+t.loot.reduce((n,l)=>n+l.bag.length,0)+')'):'')+(G.gates.includes(p.k)&&!t.m.length?btn('bank',0,'Extract'):'')+btn('wait',0,'Wait'))
 if(p.h&&p.stun)$('actions').innerHTML=''
 $('queued').textContent=p.h&&p.stun?'Stunned · Next move skipped. Mana still regenerates.':p.q?'Queued · '+({move:'Travel to '+String.fromCharCode(65+p.q.i%9)+(1+Math.floor(p.q.i/9)),hit:'Punch',parry:'Parry · Block the first attacker for free. Miss and lose all mana. Loser skips one move.',skill:'Slash',bank:'Extract',run:'Run',wait:'Wait',loot:'Loot'}[p.q.a]):!p.h?'Your vault is safe.':choices.length?'Choose a move or wait for mana.':'Click a neighboring tile or use arrow keys.'
 $('tabs').innerHTML=['Bag','Gear','Vault'].map((n,i)=>btn('tab',i,n+' '+[p.bag.length+'/20',p.eq.filter(x=>x!==null).length+'/12',p.vault.length+'/100'][i],tab===n?'active':'')).join('')
 let item=n=>G.items[n][0]+' · '+G.items[n][2]
 $('panel').innerHTML=tab==='Gear'?p.eq.map((n,i)=>n===null?'<div>'+G.slots[i]+' —</div>':btn('off',i,'Remove '+item(n))).join(''):tab==='Bag'?p.bag.map((n,i)=>'<div>'+btn('equip',i,'Equip '+item(n))+(p.k===36?btn('store',i,'Store'):'')+'</div>').join('')||'Defeat a monster, then choose Loot.':p.k!==36?'Return to camp to access your vault.':p.vault.map((n,i)=>btn('take',i,'Take '+item(n))).join('')||'Extract at a gold gate to save your gear.'
 $('log').textContent=p.log.join('\n')
}
function solo(){localStorage.maikaSave=JSON.stringify(world);paint()}
async function sync(a,i){
 if(busy&&!a)return
 if(busy)return setTimeout(()=>sync(a,i),150)
 busy=true
 try{
 let r=await fetch('/play',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,a,i})})
 if(!r.ok)throw Error()
 let v=await r.json();world=v.world;p=world.players[v.id];deadline=Date.now()+v.left;paint()
 }catch{$('mode').textContent='Disconnected · retrying'}finally{busy=false}
}
function send(a,i){
 if(!p)return
 if(a==='tab'){tab=['Bag','Gear','Vault'][i];return paint()}
 if(a==='target'){target=i;return paint()}
 if(p.h&&p.stun&&!['equip','off','take','store'].includes(a))return
 if(cloud){
  if(ready&&socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({a,i,turn:world.turn}))
  return
 }
 if(online)return sync(a,i)
 if(a==='reset'&&!p.h)p=G.spawn(world,p.id,p.vault)
 else if(['take','store','equip','off'].includes(a))G.gear(p,a,i)
 else p.q={a,i}
 solo()
}
document.onclick=e=>{let {a,i}=e.target.dataset;if(a)send(a,Number(i))}
$('map').onclick=e=>{let b=e.target.getBoundingClientRect(),k=Math.floor((e.clientX-b.left)*9/b.width)+9*Math.floor((e.clientY-b.top)*9/b.height);if(p&&G.near(p.k,k))send('move',k)}
document.onkeydown=e=>{let n={ArrowLeft:-1,ArrowRight:1,ArrowDown:9,ArrowUp:-9}[e.key];if(p&&n){e.preventDefault();if(G.near(p.k,p.k+n))send('move',p.k+n)}}
let cloud=false,ready=false,socket,soloTimer,session,retryTimer,refreshTimer,watchdog
let attempt=0,generation=0,registering=false
const board=document.querySelector('main')
const authBase='https://mihknimofaneigopbznv.supabase.co/auth/v1/'
const apikey='sb_publishable_BL-z5Fyq05AVd8v81G3y_w_XS6yevVx'
const authKey='maika.session.v1'
const playingKey='maika.online.v1'
function startSolo(){
 clearInterval(soloTimer)
 $('join').hidden=false
 world=JSON.parse(localStorage.maikaSave||'null')||G.world();p=world.players[101]||G.spawn(world,101);solo()
 deadline=Date.now()+5000
 soloTimer=setInterval(()=>{G.step(world);p=world.players[101];deadline=Date.now()+5000;solo()},5000)
}
function disconnect(){
 generation++
 clearTimeout(retryTimer);clearTimeout(refreshTimer);clearTimeout(watchdog)
 ready=false
 socket?.close();socket=null
}
function lobby(message='',retry=false){
 disconnect()
 cloud=true
 clearInterval(soloTimer)
 p=world=target=null;tab='Bag'
 board.hidden=true
 $('join').hidden=true
 $('leave').hidden=false
 $('connect').hidden=false
 $('clock').textContent=$('notice').textContent=''
 $('mode').textContent='Online'
 $('feedback').textContent=message
 $('retry').hidden=!retry
 $('credentials').hidden=!!session
 $('welcome').textContent=session?'Entering Greenreach':'Join the shared world'
 $('logout').hidden=!session
 $('password').value=''
 if(!session)$('google').focus()
}
function toSolo(){
 disconnect()
 sessionStorage.removeItem(playingKey)
 cloud=false;tab='Bag';target=null
 $('connect').hidden=$('leave').hidden=true
 $('password').value=$('notice').textContent=''
 $('logout').hidden=!session
 startSolo()
}
function configureForm(signup){
 registering=signup
 $('welcome').textContent=signup?'Create your account':'Join the shared world'
 $('email').type=signup?'email':'text'
 document.querySelector('label[for=email]').textContent=signup?'Email address':'Guest username or email'
 $('password').autocomplete=signup?'new-password':'current-password'
 $('password').minLength=signup?8:1
 $('password').placeholder=signup?'At least 8 characters':''
 $('submitAuth').textContent=signup?'Create account':'Sign in & play'
 $('toggleAuth').textContent=signup?'Already registered? Sign in':'Create an account'
 $('password').value=$('feedback').textContent=''
}
async function auth(path,body,token){
 const headers={apikey,'Content-Type':'application/json'}
 if(token)headers.Authorization='Bearer '+token
 const response=await fetch(authBase+path,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(15000)})
 if(!response.ok){
  const {code}=await response.json().catch(()=>({}))
  const message=response.status===429?'Too many attempts. Please wait a minute.':({
   email_not_confirmed:'Confirm your email before signing in.',
   invalid_credentials:'Check your email address and password.',
   weak_password:'Choose a stronger password.',
   email_address_invalid:'Enter a valid email address.'
  })[code]||'Could not complete sign-in. Check your details and try again.'
  throw Object.assign(new Error(message),{status:response.status})
 }
 return response.status===204?{}:response.json()
}
function remember(data){
 if(!data.access_token||!data.refresh_token)throw Error()
 session={token:data.access_token,refresh:data.refresh_token,until:Date.now()+1000*(data.expires_in||3600)}
 sessionStorage.setItem(authKey,JSON.stringify(session))
}
function forget(){
 session=null;sessionStorage.removeItem(authKey);sessionStorage.removeItem(playingKey)
}
$('toggleAuth').onclick=()=>configureForm(!registering)
$('credentials').onsubmit=async event=>{
 event.preventDefault()
 const current=generation
 const form={email:registering?$('email').value.trim():address($('email').value.trim()),password:$('password').value}
 $('submitAuth').disabled=$('toggleAuth').disabled=true
 $('feedback').textContent=registering?'Creating your account…':'Signing in…'
 try{
  const data=await auth(registering?'signup':'token?grant_type=password',form)
  if(current!==generation)return
  if(registering&&!data.access_token){
   configureForm(false)
   $('feedback').textContent='Check your inbox for a confirmation link, then sign in here.'
   return
  }
  remember(data);configureForm(false);joinWorld()
 }catch(error){
  if(current===generation)$('feedback').textContent=error.status?error.message:'Could not reach sign-in. Check your connection.'
 }finally{$('submitAuth').disabled=$('toggleAuth').disabled=false}
}
function joinWorld(){
 attempt=0
 lobby(session?'Connecting to Greenreach…':'')
 if(session)connectWorld()
}
function retryWorld(){
 if(++attempt>5)return lobby('The world is unavailable. Try again shortly.',true)
 const seconds=Math.min(16,2**(attempt-1))
 lobby('Lost connection. Rejoining in '+seconds+'s…')
 retryTimer=setTimeout(connectWorld,seconds*1000)
}
async function connectWorld(){
 disconnect()
 const current=generation
 if(session.until<Date.now()+60000){
  try{
   const renewed=await auth('token?grant_type=refresh_token',{refresh_token:session.refresh})
   if(current!==generation)return
   remember(renewed)
  }catch(error){
   if(current!==generation)return
   if(![400,401,403].includes(error.status))return retryWorld()
   forget();return lobby('Your session has ended. Sign in again.')
  }
 }
 const url=new URL('/world',location.href)
 url.protocol=location.protocol==='https:'?'wss:':'ws:'
 const ws=socket=new WebSocket(url)
 const alive=()=>current===generation&&ws===socket
 function monitor(){
  clearTimeout(watchdog)
  watchdog=setTimeout(()=>{if(alive())retryWorld()},25000)
 }
 monitor()
 ws.onopen=()=>{if(alive())ws.send(JSON.stringify({token:session.token}))}
 ws.onmessage=event=>{
  if(!alive())return
  let data
  try{data=JSON.parse(event.data)}catch{return retryWorld()}
  if(data.error){
   $(ready?'notice':'feedback').textContent=String(data.error).slice(0,160)
   return
  }
  if(!data.world?.players?.[data.id])return retryWorld()
  monitor()
  attempt=0;ready=true
  sessionStorage.setItem(playingKey,'1')
  world=data.world;p=world.players[data.id]
  deadline=Date.now()+data.left
  board.hidden=false;$('connect').hidden=true
  $('notice').textContent=data.saving?'World active · Cloud save pending.':''
  paint()
 }
 ws.onclose=event=>{
  if(!alive())return
  if(event.code===4001)return lobby('This ranger joined from another window.',true)
  if(event.code===4003&&session.until>Date.now()+60000){
   forget();return lobby('Connection denied. Please sign in again.')
  }
  retryWorld()
 }
 refreshTimer=setTimeout(connectWorld,Math.max(1000,session.until-Date.now()-55000))
}
$('retry').onclick=$('join').onclick=joinWorld
$('leave').onclick=toSolo
$('logout').onclick=async()=>{
 const token=session?.token
 forget();configureForm(false);$('email').value='';$('returning').open=false;lobby()
 try{if(token)await auth('logout?scope=local',{},token)}
 catch{$('notice').textContent='Signed out of this tab. The server could not confirm sign-out.'}
}
function address(name){return /^ranger[a-f0-9]{12}$/i.test(name)?name.toLowerCase()+'@guest.maikasword.invalid':name}
$('guest').onclick=async()=>{
 $('credentials').hidden=$('leave').hidden=true
 $('feedback').textContent='Creating your ranger…'
 try{
  const r=await fetch(authBase.replace('/auth/v1/','/functions/v1/maika-guest'),{method:'POST',headers:{apikey},signal:AbortSignal.timeout(18000)})
  if(!r.ok)throw Error(r.status===429?'Guest limit reached. Try again in an hour.':'Guest creation unavailable. Try again later.')
  const {username,password}=await r.json()
  $('handle').value=username;$('secret').value=password
  $('ticket').hidden=false;$('feedback').textContent=''
 }catch(e){lobby(e.message)}
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('handle').value+'\n'+$('secret').value);$('copy').textContent='Copied'}
 catch{$('feedback').textContent='Select and copy each field manually.'}
}
$('enter').onclick=()=>{
 configureForm(false)
 $('email').value=$('handle').value;$('password').value=$('secret').value
 $('handle').value=$('secret').value=''
 $('copy').textContent='Copy both'
 $('ticket').hidden=true;$('credentials').hidden=$('leave').hidden=false
 $('returning').open=true;$('credentials').requestSubmit()
}
fetch(authBase+'settings',{headers:{apikey}}).then(r=>r.json()).then(s=>{
 if(s.external?.google===false){$('google').disabled=true;$('google').textContent='Google sign-in · Coming soon'}
}).catch(()=>{})
$('google').onclick=async()=>{
 const verifier=crypto.randomUUID()+crypto.randomUUID()
 sessionStorage.maikaVerifier=verifier
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
 const challenge=btoa(String.fromCharCode(...new Uint8Array(hash))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
 location.assign(authBase+'authorize?'+new URLSearchParams({provider:'google',redirect_to:location.origin+'/',code_challenge:challenge,code_challenge_method:'s256'}))
}
const oauthCode=new URLSearchParams(location.search).get('code')
if(oauthCode&&sessionStorage.maikaVerifier){
 const code_verifier=sessionStorage.maikaVerifier
 delete sessionStorage.maikaVerifier
 history.replaceState(null,'',location.pathname)
 lobby('Signing in with Google…')
 $('credentials').hidden=$('leave').hidden=true
 auth('token?grant_type=pkce',{auth_code:oauthCode,code_verifier}).then(data=>{remember(data);joinWorld()}).catch(()=>lobby('Google sign-in failed. Try again.'))
}else if(online){sync();setInterval(()=>sync(),750)}
else{
 const callback=new URLSearchParams(location.hash.slice(1))
 // Never adopt a bearer token from a link. Require a password on this device.
 if(callback.has('access_token')||callback.has('error')){
  history.replaceState(null,'',location.pathname)
  forget()
  lobby(callback.has('error')?'The confirmation link may have expired.':'Email link received. Sign in to play.')
 }else{
  try{session=JSON.parse(sessionStorage.getItem(authKey))}catch{forget()}
  if(session)joinWorld()
  else lobby()
 }
}
setInterval(()=>{if(world)$('clock').textContent='Turn '+(world.turn+1)+' · '+Math.max(0,(deadline-Date.now())/1000).toFixed(1)+'s'},100)

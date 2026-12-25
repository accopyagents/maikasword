const $=id=>document.getElementById(id),G=Game
let world,p,target,deadline=Date.now()+5000,chosenName,claimSession,claimMessage
const btn=(a,i,label,cls='')=>'<button class="'+cls+'" data-a="'+a+'" data-i="'+i+'">'+label+'</button>'
let clockOffset=0
let preparing=false,drawer=''
function openDrawer(next){
 drawer=drawer===next?'':next

 if(p)paint()
}
$('deploy').onclick=()=>{send('deploy',0);p.prep=false;preparing=false;drawer='';paint()}
$('pack').onclick=()=>openDrawer('bag')
$('squad').onclick=()=>openDrawer('party')

$('closePanel').onclick=$('closeBag').onclick=()=>openDrawer('')
let wide=false,battle=null,watching=false
scenery($('sky').getContext('2d'))
let walking=null,walkTurn=-1,held=null
function releaseDirection(source){
 if(!held||source!=null&&source!==held.source)return
 clearTimeout(held.timer)
 held=null
}
function stopWalking(){
 releaseDirection()
 walking=null
 if(p)delete p.walkTo
}
function direction(k,source){
 if(!G.near(p.k,k))return
 const [x,y]=G.coords[p.k],[u,v]=G.coords[k],dx=u-x,dy=v-y
 if((walking?.dx===dx&&walking.dy===dy)||(p.q?.a==='move'&&p.q.i===k)){
  stopWalking()
  p.q=null
  send('cancelMove',k)
  paint()
  return
 }
 if(!G.allowed(world,p,'move',k)||p.stun||!p.h)return
 stopWalking()
 // Remember the destination immediately so a second tap can cancel before the server echo.
 p.q={a:'move',i:k}
 send('move',k)
 paint()
 if(world.fights?.[p.k])return
 const started=world.turn
 held={source,timer:setTimeout(()=>{
  held=null
  if(!ready||!p||preparing||wide||battle||drawer)return
  walking={dx,dy}
  walkTurn=started
  advanceWalk()
  paint()
 },400)}
}
function advanceWalk(){
 if(!walking)return
 const next=G.offset(p.k,walking.dx,walking.dy)
 if(!p.h||p.stun||world.fights?.[p.k]||!G.near(p.k,next)||!G.allowed(world,p,'move',next))return stopWalking()
 p.walkTo=next
 if(walkTurn!==world.turn){
  walkTurn=world.turn
  send('move',next)
 }
}
function statRow(label,n,value){
 return '<div class="row stat"><canvas width=12 height=12 data-stat="'+n+'" aria-hidden=true></canvas><span>'+label+'</span><b>'+value+'</b></div>'
}
function showGround(t,locked){
 const el=$('ground')
 const entries=locked?[]:t.ground||[]
 el.hidden=!entries.length
 const key=JSON.stringify([entries,p.q?.a==='loot'?p.q.i:null,p.bag.length])
 if(el.dataset.key===key)return
 el.dataset.key=key
 el.replaceChildren()
 if(!entries.length)return
 const caption=document.createElement('small')
 caption.textContent=p.bag.length>=20?'Bag full':'Ground · '+entries.length+' · Pick one'
 const cells=document.createElement('div')
 cells.className='cells'
 for(const {id,item} of entries){
  const b=document.createElement('button'),icon=document.createElement('canvas')
  b.className='cell'+(p.q?.a==='loot'&&p.q.i===id?' picked':'')
  b.title=b.ariaLabel='Pick up '+labelItem(item)
  b.disabled=p.bag.length>=20
  b.onclick=()=>send('loot',id)
  icon.width=icon.height=12
  drawItem(icon.getContext('2d'),item)
  b.append(icon);cells.append(b)
 }
 el.append(caption,cells)
}
function paint(){
 board.hidden=false
 $('death').hidden=!!p.h
 if(!p.h)return showDeath()
 const f=world.fights?.[p.k],playing=G.fighter(f,p.id),team=G.team(world,p.id),leader=team[0]===p.id
 if(!f||playing)watching=false
 const wasBattle=!!battle
 battle=playing||watching?f:null
 preparing=!!(p.prep&&p.h&&!battle)
 if(preparing){wide=false;drawer=''}
 if(battle&&!wasBattle||!p.h)drawer=''
 if(battle||!p.h)wide=false
 updateClock()
 board.className=preparing?'prep':battle?'battle':wide?'wide':'fieldView'
 $('inventory').hidden=!preparing&&drawer!=='bag'
 $('profile').hidden=$('deploy').hidden=!preparing
 $('closeBag').hidden=preparing
 $('storageTitle').textContent=preparing?'Prep vault':'Inventory'
 $('drawer').hidden=drawer!=='party'

 $('party').hidden=drawer!=='party'
 $('drawerName').textContent='Party'
 $('squad').classList.toggle('active',!!world.invite)
 $('ranger').textContent=p.username
 $('stage').hidden=preparing
 if(battle||!p.h)wide=false
 $('arena').hidden=!battle
 $('map').hidden=!!battle
 $('atlas').hidden=!!battle||preparing||!p.h
 $('atlas').textContent=wide?'Close map · M':'Map · M'
 $('phase').textContent=battle?playing?'Combat · 10s max':'Spectating': 'Travel · 5s'
 $('legend').textContent=battle?(playing?'Your side on the left  ·  Choose a target':'Spectating · Parties locked'):wide?'Gold frame: You · ◆ Gate · Press M to close':'WASD / arrows to move · ◆ Gate'
 const nearby=Object.values(world.players).filter(o=>o.h&&o.k===p.k&&!team.includes(o.id))
 const name=id=>id===p.id?'You':(world.players[id]?.username||'Ranger '+Math.abs(id))+(G.safe(world.players[id])?' · PvP Safe':'')+(world.players[id]?.idle?' · Idle':'')
 $('count').textContent=team.length+' / 4'
 $('party').innerHTML=team.map((id,i)=>'<div>'+name(id)+(i?'':' · Leader')+' · '+world.players[id].h+' HP</div>').join('')+
 (!f&&team.length>1?btn('leaveParty',0,'Leave party'):'')+
 (!f&&world.invite&&team.length===1?'<div>'+name(world.invite)+' invited you</div>'+btn('accept',world.invite,'Accept')+btn('decline',0,'Decline'):'')+
 (!f&&leader&&team.length<4?nearby.filter(o=>!o.idle&&G.team(world,o.id).length===1).map(o=>btn('invite',o.id,'Invite '+name(o.id))).join(''):'')+
 (team.length===1&&!nearby.length?'Meet a ranger here to invite them.':'')

 let s=G.stats(p),t=world.tiles[p.k],d=G.depth(p.k)

 $('mode').textContent=p.username
 const lines=statRow('Power',0,s.pow)+statRow('Dex',13,s.dex)+statRow('Armor',1,s.arm)
 const mana=statRow('Mana',12,p.m+' / '+s.mana)
 $('summary').innerHTML=(G.safe(p)?'<b>🛡 PvP Safe</b>':'')+lines+mana+statRow('HP',14,p.h+' / '+s.hp)
 $('location').style.setProperty('--tier',regions[d][4])
 if(wide)$('legend').innerHTML='<b>◈ You · '+G.label(p.k)+'</b>'+regions.slice(1).map(([n,color],i)=>'<span><i style="background:'+color+'"></i>'+('T'+(i+1))+' '+n+'</span>').join('')
 $('coord').title=G.safe(p)?'Leaving the green area or starting PvP ends spawn protection.':''
 $('zone').textContent=wide?'World map · 25 × 25':battle?(playing?'In combat':'Watching') :['Greenreach','Foxglove Woods','Mossbank','The Hollow','World Core'][d]
 $('coord').textContent=G.label(p.k)+' · '+('Tier '+['','I','II','III','IV'][d])+(G.safe(p)?' · 🛡 PvP Safe':d?' · PvP on':' · PvP off')
 $('stats').innerHTML=statRow('HP',14,p.h+' / '+s.hp)+'<progress value='+p.h+' max='+s.hp+'></progress>'+mana+'<progress id=mana value='+p.m+' max='+s.mana+'></progress>'+lines
 for(const icon of document.querySelectorAll('[data-stat]'))drawItem(icon.getContext('2d'),Number(icon.dataset.stat))
 $('mana').title='Regenerate '+s.mana/10+' mana per turn'
 if(p.stun)$('stats').innerHTML+='<b>Stunned · 1 move</b>'
 let choices=playing?G.enemies(f,p.id).map((id,index)=>{
  const o=f.mob?t.m.find(m=>m.id===id):world.players[id]
  const state=f.mob&&f.tactics?.[id]
  const move=state?.last?' · '+state.last+(state.power?' (+'+state.power+' attack)':'')+(state.shield?' (guarded)':''):''
  return [id,(f.mob?o.name+' '+(index+1):name(id))+' · '+o.h+' HP'+(o.stun?' · Stunned':'')+move]
 }):[]
 if(!choices.some(x=>x[0]===target))target=choices[0]?.[0]
 draw(world,p,wide,battle,preparing)
 $('targets').innerHTML=choices.map(([i,n])=>btn('target',i,n,i===target?'active':'')).join('')
 $('title').textContent=choices.length?'Choose a target':f?'Fight in progress':'Explore'
 let actions=btn('wait',0,'Wait')
 if(playing)actions=btn('hit',target,'Punch · 2 MP')+(p.eq[0]===0?btn('skill',target,'Slash · 5 MP'):'')+btn('parry',target,'Parry · risk '+p.m+' MP')+(leader?btn('run',0,'Run · 10 MP · '+Math.round(G.runOdds(world,p))+'%'):'')+actions
 else if(f)actions=btn('watch',0,watching?'Back to tile':'Watch fight')
 else {
  if(G.pvp(p.k)&&leader)actions=nearby.filter(o=>!G.safe(o)).map(o=>btn('fight',o.id,'Fight '+name(o.id)+(G.safe(p)?' · Lose PvP Safe':''))).join('')+actions

  if(leader&&G.gates.includes(p.k))actions=btn('bank',0,team.length>1?'Extract party':'Extract')+actions
 }
 $('actions').innerHTML=actions
 if(p.h&&p.stun)$('actions').innerHTML=''
 $('queued').textContent=p.h&&p.stun?'Stunned · Next move skipped. Mana still regenerates.':p.q?'✓ Queued · '+({move:'Travel to '+(p.q.a==='move'?G.label(p.q.i):''),fight:'Start fight',hit:'Punch',parry:'Parry · Block the first attacker for free. Miss and lose all mana. Loser skips one move.',skill:'Slash',bank:'Extract',run:'Run',wait:'Wait',loot:'Loot'}[p.q.a])+(['hit','skill'].includes(p.q.a)?' → '+(choices.find(([id])=>id===p.q.i)?.[1]||'target'):''):!p.h?'Start a new run.':choices.length?'Choose a move. The round resolves when everyone is ready.':f?'Wait for the fight to finish or leave the tile.':!leader?'Your party leader controls travel.':wide?'Press M to return to your ranger.':'Tap to step · Hold to walk · Tap again to cancel.'
 $('queued').classList.toggle('walking',!!walking)
 if(walking)$('queued').textContent='Auto-walk '+(walking.dx===1?'→':walking.dx===-1?'←':walking.dy===1?'↓':'↑')+' · Tap again to stop'
 if(p.q?.a==='loot'){
  const drop=t.ground?.find(x=>x.id===p.q.i)
  $('queued').textContent=drop?'Queued · Pick up '+G.items[drop.item][0]:'Item unavailable'
 }
 showGround(t,!!f||!p.h||preparing||wide)
 renderSlots()

 pixelLabel($('title'),$('title').textContent)

 $('members').textContent=team.map(id=>name(id)+'  ·  '+world.players[id].h+' HP').join('\n')
}
function send(a,i,extra={}){
 if(!p)return
 if(['wait','loot','bank','fight'].includes(a))stopWalking()
 if(a==='invite')$('notice').textContent='Inviting Ranger '+Math.abs(i)+'…'
 if(a==='watch'){watching=!watching;return paint()}

 if(a==='target'){target=i;return paint()}
 if(p.h&&p.stun&&!['cancelMove','equip','off','take','store','transfer'].includes(a))return
 if(['fight','move','hit','skill','parry','run','loot','bank'].includes(a)&&!G.allowed(world,p,a,i))return
 if(ready&&socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({...extra,a,i,turn:world.turn,round:battle?.round??0}))
}
document.onclick=e=>{let {a,i}=e.target.dataset;if(a)send(a,Number(i))}
$('atlas').onclick=()=>{if(p?.h&&!battle&&!preparing){drawer='';wide=!wide;paint()}}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
const travelMap=$('map')
travelMap.oncontextmenu=e=>e.preventDefault()
travelMap.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return
 if(!p||wide||battle||preparing||drawer)return
 const b=e.target.getBoundingClientRect(),size=Math.min(b.width,b.height)
 const scale=Math.min(b.width/e.target.width,b.height/e.target.height)
 const tile=delta=>Math.floor(delta/(42*scale)+.5)
 const k=G.offset(p.k,tile(e.clientX-b.left-b.width/2),tile(e.clientY-b.top-b.height/2))
 if(!G.near(p.k,k))return
 e.preventDefault()
 travelMap.setPointerCapture(e.pointerId)
 direction(k,e.pointerId)
}
travelMap.onpointerup=travelMap.onpointercancel=travelMap.onlostpointercapture=e=>releaseDirection(e.pointerId)
document.onkeyup=e=>releaseDirection(e.key.toLowerCase())
window.addEventListener('blur',()=>releaseDirection())
document.onkeydown=e=>{
 if(!p?.h||e.ctrlKey||e.metaKey||e.altKey)return
 const key=e.key.toLowerCase()
 if(preparing)return
 if(key==='escape'&&drawer){openDrawer('');return}
 if(key==='b'&&!wide&&!e.repeat){openDrawer('bag');return}
 if(drawer)return
 if(key==='m'||key==='escape'&&wide){if(!e.repeat)$('atlas').click();return}
 const dir={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowdown:[0,1],s:[0,1],arrowup:[0,-1],w:[0,-1]}[key]
 if(!dir||wide||battle||e.repeat)return
 e.preventDefault()
 const k=G.offset(p.k,...dir)
 direction(k,key)
}
let ready=false,socket,session,retryTimer,refreshTimer,watchdog
let attempt=0,generation=0
const board=document.querySelector('main')
const authBase='https://mihknimofaneigopbznv.supabase.co/auth/v1/'
const apikey='sb_publishable_BL-z5Fyq05AVd8v81G3y_w_XS6yevVx'
const authKey='maika.session.v1'
const playingKey='maika.online.v1'
function disconnect(){
 stopWalking()
 generation++
 clearTimeout(retryTimer);clearTimeout(refreshTimer);clearTimeout(watchdog)
 ready=false
 socket?.close();socket=null
}
function lobby(message='',retry=false){
 disconnect()
 $('picker').hidden=$('claimBox').hidden=true
 p=world=target=null;preparing=false;drawer=''
 wide=watching=false;battle=null;$('atlas').hidden=true
 board.hidden=true
 $('connect').hidden=false
 $('clock').textContent=$('notice').textContent=''
 $('mode').textContent=''
 $('feedback').textContent=message
 $('retry').hidden=!retry
 $('credentials').hidden=!!session
 $('logout').hidden=!session

 if(!session)$('google').focus()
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
 ws.onopen=()=>{if(alive())ws.send(JSON.stringify({token:session.token,claim:claimSession?.token,name:chosenName}))}
 ws.onmessage=event=>{
  if(!alive())return
  let data
  try{data=JSON.parse(event.data)}catch{return retryWorld()}
  if(data.chooseName){
   disconnect()
   $('picker').hidden=false
   $('credentials').hidden=true
   $('feedback').textContent=data.taken?'That name is taken. Choose another.':''
   if(!chosenName)generateName()
   $('handle').focus()
   return
  }
  if(data.error){
   $(ready?'notice':'feedback').textContent=String(data.error).slice(0,160)
   return
  }
  if(!data.world?.players?.[data.id])return retryWorld()
  monitor()
  attempt=0;ready=true
  chosenName=claimSession=null
  sessionStorage.removeItem('maisword.claim')
  $('claimBox').hidden=!data.guest
  presence(data.online)
  sessionStorage.setItem(playingKey,'1')
  world=data.world;p=world.players[data.id]
  if(p.prep)stopWalking()
  advanceWalk()
  clockOffset=(data.serverNow??Date.now())-Date.now()
  deadline=Date.now()+data.left
  board.hidden=false;$('connect').hidden=true
  $('notice').textContent=claimMessage||(data.saving&&!data.guest?'World active · Cloud save pending.':'')
  paint()
 }
 ws.onclose=event=>{
  if(!alive())return
  if(claimSession&&[4003,4009].includes(event.code)){
   session=claimSession;claimSession=null
   sessionStorage.removeItem('maisword.claim')
   sessionStorage.setItem(authKey,JSON.stringify(session))
   claimMessage='Claim failed. Use a Google account without a ranger.'
   return joinWorld()
  }
  if(event.code===4001)return lobby('This ranger joined from another window.',true)
  if(event.code===4003&&session.until>Date.now()+60000){
   forget();return lobby('Connection denied. Please sign in again.')
  }
  retryWorld()
 }
 refreshTimer=setTimeout(connectWorld,Math.max(1000,session.until-Date.now()-55000))
}
$('retry').onclick=joinWorld
$('logout').onclick=async()=>{
 const token=session?.token
 forget();chosenName=claimMessage=claimSession=null;sessionStorage.removeItem('maisword.claim');lobby()
 try{if(token)await auth('logout?scope=local',{},token)}
 catch{$('notice').textContent='Signed out of this tab. The server could not confirm sign-out.'}
}
async function accountRequest(body){
 const r=await fetch(authBase.replace('/auth/v1/','/functions/v1/maika-guest'),{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(18000)})
 if(!r.ok)throw Object.assign(Error(r.status===429?'Try again later.':'Guest creation unavailable.'),{status:r.status})
 return r.json()
}
$('guest').onclick=async()=>{
 $('credentials').hidden=true
 $('feedback').textContent='Connecting…'
 try{remember(await accountRequest({}));joinWorld()}
 catch(e){lobby(e.status?e.message:'Could not connect. Try again.')}
}
function generateName(){
 const pick=a=>a[Math.floor(Math.random()*a.length)]
 $('handle').value=pick(['Moss','Amber','Dawn','River','Iron','Ash','Wild','Star','Oak','Gold'])+pick(['Fox','Rune','Wolf','Finch','Blade','Hawk','Leaf','Bear','Wisp','Fern'])+Math.floor(Math.random()*10000)
}
$('generate').onclick=generateName
$('picker').onsubmit=e=>{
 e.preventDefault()
 chosenName=$('handle').value.trim()
 joinWorld()
}
$('google').onclick=()=>googleLogin(false)
$('claim').onclick=()=>googleLogin(true)
async function googleLogin(claim){
 if(claim)sessionStorage.setItem('maisword.claim',JSON.stringify(session))
 else sessionStorage.removeItem('maisword.claim')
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
 $('credentials').hidden=true
 auth('token?grant_type=pkce',{auth_code:oauthCode,code_verifier}).then(data=>{
  claimSession=JSON.parse(sessionStorage.getItem('maisword.claim')||'null')
  remember(data);joinWorld()
 }).catch(restoreGuest)
}
else{
 const callback=new URLSearchParams(location.hash.slice(1))
 // Never adopt a bearer token from a link. Only use the PKCE callback above.
 if(callback.has('access_token')||callback.has('error')){
  history.replaceState(null,'',location.pathname)
  if(sessionStorage.getItem('maisword.claim'))restoreGuest()
  else {forget()
  lobby(callback.has('error')?'The confirmation link may have expired.':'Email link received. Sign in to play.')}
 }else{
  try{session=JSON.parse(sessionStorage.getItem(authKey))}catch{forget()}
  if(session){
   const previous=JSON.parse(sessionStorage.getItem('maisword.claim')||'null')
   if(previous&&previous.token!==session.token)claimSession=previous
   joinWorld()
  }
  else lobby()
 }
}
function updateClock(){
 if(!world)return
 if(!p.h){
  const note=p.death?.items.length?(Date.now()+clockOffset<p.death.expires?'Drops last up to five minutes.':'The drops have expired.'):''
  const message=(note?note+' ':'')+'Banked items are safe.'
  if($('remains').textContent!==message)$('remains').textContent=message
  return
 }
 const el=$('clock')
 const ms=battle?.ends?battle.ends-clockOffset-Date.now():deadline-Date.now()+(battle?(battle.due-world.turn-1)*5000:0)
 if(preparing||battle){
  el.textContent=preparing?'New run':'Combat · '+Math.max(0,ms/1000).toFixed(1)+'s'
  return
 }
 // Hold the last frame until the server acknowledges the next world turn.
 const frame=Math.max(1,Math.min(5,Math.ceil(ms/1000)))
 if(el.firstElementChild?.dataset.frame===String(frame))return
 const icon=document.createElement('canvas')
 icon.width=56;icon.height=32
 icon.dataset.frame=String(frame)
 icon.setAttribute('role','img')
 icon.setAttribute('aria-label','World turn in '+frame+(frame===1?' second':' seconds'))
 drawClock(icon.getContext('2d'),frame)
 el.replaceChildren(icon)
}
setInterval(updateClock,50)

function restoreGuest(){
 session=JSON.parse(sessionStorage.getItem('maisword.claim')||'null')
 sessionStorage.removeItem('maisword.claim')
 if(session){claimMessage='Google sign-in cancelled. Your guest is still active.';joinWorld()}
 else lobby('Google sign-in failed. Try again.')
}
function pixelLabel(el,label){
 const glyphs='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ -'
 const font=['7555557','2622227','7117447','7117117','5557111','7447117','7447557','7111222','7557557','7557117','2557555','6556556','3444443','6555556','7446447','7446444','3445553','5557555','7222227','1111152','5564655','4444447','5775555','5777755','2555552','6556444','2555573','6556555','3442116','7222222','5555557','5555552','5555775','5552555','5552222','7112447','0000000','0007000']
 const canvas=document.createElement('canvas')
 canvas.width=label.length*8;canvas.height=14;canvas.className='pixel'
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fff0cd'
 Array.from(label.toUpperCase()).forEach((ch,i)=>{
  const rows=font[glyphs.indexOf(ch)]||font[36]
  for(let y=0;y<7;y++)for(let x=0;x<3;x++)if(Number(rows[y])&(4>>x))ctx.fillRect(8*i+2*x,2*y,2,2)
 })
 el.setAttribute('aria-label',label)
 canvas.innerText=label
 el.replaceChildren(canvas)
}
function presence(n){
 const live=Number.isInteger(n)
 $('presence').classList.toggle('live',live)
 pixelLabel($('population'),live?n+(n===1?' player online':' players online'):'- online')
}
async function poll(){
 if(ready||document.hidden)return
 try{
  const data=await (await fetch('/online',{cache:'no-store'})).json()
  if(!ready)presence(data.online)
 }catch{if(!ready)presence(null)}
}
poll();setInterval(poll,10000)

window.addEventListener('resize',()=>{if(p&&!board.hidden)draw(world,p,wide,battle,preparing)})

let page=0,selected=null,slotKey='',drag=null
const panel=$('panel')
const positions={bag:[],vault:[]}
const labelItem=n=>G.items[n][0]+' · '+G.items[n][2]
function renderSlots(){
 const open=!$('inventory').hidden
 const key=JSON.stringify([open,preparing,page,p.id,p.eq,p.bag,preparing?p.vault:null])
 if(key===slotKey)return
 slotKey=key
 selected=null
 panel.replaceChildren()
 if(!open)return
 $('hint').textContent='Drag an item or tap it, then choose a slot.'
 for(const kind of preparing?['eq','bag','vault']:['eq','bag']){
  const data=p[kind],limit={eq:12,bag:20,vault:100}[kind]
  const pos=positions[kind]
  if(pos){
   pos.length=Math.min(pos.length,data.length)
   for(let n=0;pos.length<data.length;n++)if(!pos.includes(n))pos.push(n)
  }
  const section=document.createElement('section')
  section.className=kind
  const title=document.createElement('div')
  title.className='slotTitle'
  title.textContent=({eq:'Gear',bag:'Bag',vault:'Vault'})[kind]+'  '+data.filter(n=>n!=null).length+'/'+limit
  section.append(title)
  if(kind==='vault'){
   for(const delta of [-1,1]){
    const b=document.createElement('button')
    b.textContent=delta<0?'‹': '›'
    b.ariaLabel=delta<0?'Previous vault page':'Next vault page'
    b.disabled=page+delta<0||page+delta>4
    b.onclick=()=>{page+=delta;renderSlots()}
    title.append(b)
    if(delta<0)title.append(' '+(page+1)+'/5 ')
   }
  }
  const grid=document.createElement('div')
  grid.className='cells'
  for(let k=0;k<Math.min(limit,20);k++){
   const spot=k+(kind==='vault'?20*page:0)
   const index=pos?pos.indexOf(spot):spot
   const i=index<0?data.length:index,n=data[i]??null
   const b=document.createElement('button')
   b.className='cell'
   b.slotData={kind,i,n,spot}
   const name=kind==='eq'?G.slots[i]:kind+' '+(spot+1)
   b.title=b.ariaLabel=name+' · '+(n==null?'Empty':labelItem(n))
   if(n!=null){
    const icon=document.createElement('canvas')
    icon.width=icon.height=12
    drawItem(icon.getContext('2d'),n)
    b.append(icon)
    b.draggable=true
   }else if(kind==='eq')b.textContent=name
   grid.append(b)
  }
  section.append(grid)
  panel.append(section)
 }
}
function pick(b){
 selected?.classList.remove('picked')
 selected=b
 b?.classList.add('picked')
 $('hint').textContent=b?labelItem(b.slotData.n):'Drag an item or tap it, then choose a slot.'
}
function place(b){
 if(!selected||b===selected)return pick(null)
 const {kind:from,i,n:item}=selected.slotData,{kind:to,i:j,n:other,spot}=b.slotData
 const msg={from,i,to,j,item,other}
 pick(null)
 if(!ready||socket?.readyState!==WebSocket.OPEN)return
 if(!G.transfer({...p,eq:p.eq.slice(),bag:p.bag.slice(),vault:p.vault?.slice()},msg)){
  $('hint').textContent='That item does not fit this slot.'
  return
 }
 if(from===to&&positions[from]&&other==null){
  positions[from][i]=spot
  slotKey=''
  return renderSlots()
 }
 if(other==null){
  positions[from]?.splice(i,1)
  positions[to]?.push(spot)
 }
 send('transfer',i,msg)
}
panel.onclick=e=>{
 const b=e.target.closest('.cell')
 if(!b)return
 if(selected)place(b)
 else if(b.slotData.n!=null)pick(b)
}
panel.ondragstart=e=>{
 drag=e.target.closest('.cell')
 if(!drag||drag.slotData.n==null)return e.preventDefault()
 pick(drag)
 e.dataTransfer.setData('text/plain',drag.title)
}
panel.ondragover=e=>{if(drag)e.preventDefault()}
panel.ondrop=e=>{
 e.preventDefault()
 const b=e.target.closest('.cell')
 if(drag&&b)place(b)
 drag=null
}
panel.ondragend=()=>{drag=null}

$('restart').onclick=()=>{if(p&&!p.h)send('reset',0)}
function showDeath(){
 stopWalking()
 wide=preparing=watching=false
 battle=null;drawer=''
 $('atlas').hidden=$('inventory').hidden=$('drawer').hidden=true
 updateClock()
 if(board.className==='fallen'&&$('death').dataset.owner===String(p.id))return
 board.className='fallen'
 $('death').dataset.owner=String(p.id)
 $('mode').textContent=p.username
 $('fallenAt').textContent=regions[G.depth(p.k)][0]+' · '+G.label(p.k)
 const d=p.death
 $('defeat').textContent=!d?'Your run has ended.':d.foe?'Defeated by '+d.foe+'.':'You were offline for five minutes.'
 const lost=$('lost')
 lost.replaceChildren()
 if(d){
  const counts=new Map()
  for(const n of d.items)counts.set(n,(counts.get(n)||0)+1)
  if(!counts.size)lost.textContent='No items dropped.'
  else {
   const header=document.createElement('strong')
   header.style.width='100%'
   header.textContent='Dropped on death'
   lost.append(header)
  }
  for(const [n,count] of counts){
   const tag=document.createElement('span'),icon=document.createElement('canvas')
   icon.width=icon.height=12
   drawItem(icon.getContext('2d'),n)
   tag.append(icon,G.items[n][0]+(count>1?' ×'+count:''))
   lost.append(tag)
  }
 }
 const c=$('memorial').getContext('2d')
 drawMemorial(c)
 $('restart').focus({preventScroll:true})
}

const Game=(()=>{
const gates=[20,40,60], slots=['Hand','Offhand','Helmet','Chest','Pants','Gloves','Boots','Charm','Charm','Charm','Charm','Charm']
const items=[
 ['Sunblade',0,'+4 power'],['Buckler',1,'+1 armor'],['Oak helm',2,'+8 HP'],['Mail',3,'+2 armor'],['Breeches',4,'+10 HP'],['Gauntlets',5,'+2 power'],['Swift boots',6,'+5 dex'],
 ['Blood pearl',7,'Heal 3 per hit'],['Twin fang',7,'+5 dex'],['Ember',7,'Double power'],['Moonwell',7,'+20 mana'],['Storm eye',7,'Hit all monsters']]
// Keep the original 81 tile IDs stable for existing characters and loot.
const size=25, coords=[], grid=Array.from({length:size},()=>[])
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 if(x>=4&&x<13&&y>=8&&y<17)coords[(y-8)*9+x-4]=[x,y]
}
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 if(x<4||x>=13||y<8||y>=17)coords.push([x,y])
}
coords.forEach(([x,y],i)=>grid[y][x]=i)
const at=(x,y)=>grid[y]?.[x]
const offset=(k,dx,dy)=>at(coords[k][0]+dx,coords[k][1]+dy)
const label=k=>String.fromCharCode(65+coords[k][0])+(coords[k][1]+1)
gates.push(at(18,5),at(19,18),at(5,21),at(5,4))
function depth(k){
 const [x,y]=coords[k],r=Math.max(Math.abs(x-12),Math.abs(y-12))
 return r<=1?4:r<=3?3:r<=6?2:1
}
const pvp=k=>depth(k)>0
const safe=p=>!!p?.pvpSafe&&depth(p.k)<=1
function checkProtection(p){
 if(p.k!==36)p.prep=false
 if(depth(p.k)>1)p.pvpSafe=false
}
function near(a,b){
 if(!Number.isInteger(b)||!coords[b])return false
 const [x,y]=coords[a],[u,v]=coords[b]
 return Math.abs(x-u)+Math.abs(y-v)===1
}
// Item handles survive removals, expiry of adjacent piles and durable room reloads.
function ground(w,k){
 const entries=[]
 for(const pile of w.tiles[k].loot){
  pile.ids??=pile.bag.map(()=>w.nextDrop=(w.nextDrop??0)+1)
  pile.bag.forEach((item,index)=>entries.push({id:pile.ids[index],item}))
 }
 return entries
}
function expand(w){
 while(w.tiles.length<size*size)w.tiles.push({m:[],loot:[],last:0,next:0})
 return w
}
function world(){return expand({turn:0,players:{},tiles:[],id:0})}
function spawn(w,id,vault=[]){
 return w.players[id]={id,prep:true,pvpSafe:true,k:36,h:50,m:20,eq:Array(12).fill(null),bag:[],vault,stun:0,q:null,log:['Step onto a monster marker to fight.']}
}
function stats(p){
 let s={pow:5,dex:5,hp:50,arm:1,mana:20,heal:0,storm:false}
 for(let i of p.eq)if(i!==null){
 let key=['pow','arm','hp','arm','hp','pow','dex','heal','dex',null,'mana'][i]
 if(key)s[key]+=[4,1,8,2,10,2,5,3,5,0,20][i]
 if(i===11)s.storm=true
 }
 s.pow*=2**p.eq.filter(i=>i===9).length
 return s
}
function log(p,t){p.log=[t,...p.log].slice(0,5)}
// Keep save arrays dense. Equipment has fixed slots, including five interchangeable charms.
function transfer(p,{from,to,i,j,item,other}){
 const limits={bag:20,eq:12,vault:100}
 const valid=(key,n)=>typeof key==='string'&&Object.hasOwn(limits,key)&&Number.isInteger(n)&&n>=0&&n<limits[key]&&(key!=='vault'||p.prep&&p.k===36)
 if(!p.h||!valid(from,i)||!valid(to,j))return false
 const src=p[from],dst=p[to]
 if(item==null||src[i]!==item||(dst[j]??null)!==other)return false
 const fits=(n,key,index)=>n==null||key!=='eq'||items[n][1]===Math.min(index,7)
 if(!fits(item,to,j)||!fits(other,from,i))return false
 if(other!=null||from==='eq')src[i]=other
 else src.splice(i,1)
 dst[Math.min(j,dst.length)]=item
 const s=stats(p)
 p.h=Math.min(p.h,s.hp);p.m=Math.min(p.m,s.mana)
 return true
}
function gear(p,a,i){
 if(!Number.isInteger(i)||i<0||p.h<=0)return
 if(a==='take'&&p.prep&&p.k===36&&p.bag.length<20&&i<p.vault.length)p.bag.push(...p.vault.splice(i,1))
 if(a==='store'&&p.prep&&p.k===36&&i<p.bag.length&&p.vault.length<100)p.vault.push(...p.bag.splice(i,1))
 if(a==='equip'&&i<p.bag.length){
 let n=p.bag[i],j=items[n][1]
 if(j===7){j=p.eq.indexOf(null,7);if(j<0)j=7}
 let old=p.eq[j];p.eq[j]=n;p.bag.splice(i,1);if(old!==null)p.bag.push(old)
 }
 if(a==='off'&&i<12&&p.eq[i]!=null&&p.bag.length<20){p.bag.push(p.eq[i]);p.eq[i]=null}
 let s=stats(p);p.h=Math.min(s.hp,p.h);p.m=Math.min(s.mana,p.m)
}
// Percentage points per extra multiple of the slower actor's Dex.
function escapeChance(runner,enemy){
 return runner>=enemy
  ? Math.min(90,50+20*(runner/enemy-1))
  : Math.max(10,50-80*(enemy/runner-1))
}
function runOdds(w,p){
 if(w.fights){
  const f=w.fights[p.k]
  if(!fighter(f,p.id))return null
  const fastest=f.mob?5:Math.max(...enemies(f,p.id).map(id=>{
   const o=w.players[id]
   return o.eq?stats(o).dex:o.dex
  }))
  return escapeChance(stats(p).dex,fastest)
 }
 let fastest=w.tiles[p.k].m.some(x=>x.h>0)?5:0
 if(pvp(p.k))for(const o of Object.values(w.players)){
  if(o.id!==p.id&&o.h>0&&o.k===p.k)fastest=Math.max(fastest,o.eq?stats(o).dex:o.dex)
 }
 return fastest?escapeChance(stats(p).dex,fastest):null
}
// Each occupied combat tile has its own next resolution tick.
function team(w,id){return w.teams?.find(t=>t.includes(id))||[id]}
function fighter(f,id){return !!f&&(f.left.includes(id)||(!f.mob&&f.right.includes(id)))}
function enemies(f,id){return f.left.includes(id)?f.right:f.left}
function party(w,p,a,i){
 w.teams??=[]
 w.invites??={}
 const t=team(w,p.id),o=w.players[i]
 if(!p.h||w.fights?.[p.k])return false
 if(a==='decline'){delete w.invites[p.id];return true}
 if(a==='leaveParty'&&t.length>1){
  t.splice(t.indexOf(p.id),1)
  w.teams=w.teams.filter(x=>x.length>1)
  p.q=null
  return true
 }
 if(w.idle?.[i]||!o?.h||p===o||p.k!==o.k)return false
 const other=team(w,i)
 if(a==='invite'&&t[0]===p.id&&t.length<4&&other.length===1){
  w.invites[i]=p.id
  return true
 }
 if(a==='accept'&&w.invites[p.id]===i&&t.length===1&&other[0]===i&&other.length<4){
  delete w.invites[p.id]
  if(other.length===1)w.teams.push(other)
  other.push(p.id)
  p.q=null
  return true
 }
 return false
}
function encounters(w){
 const fights=w.fights??={}
 for(const p of Object.values(w.players))checkProtection(p)
 const live=id=>w.players[id]?.h
 w.teams=(w.teams||[]).map(t=>t.filter(live)).filter(t=>t.length>1&&t.every(id=>w.players[id].k===w.players[t[0]].k))
 for(const [id,from] of Object.entries(w.invites||{})){
  if(!live(id)||!live(from)||w.players[id].k!==w.players[from].k)delete w.invites[id]
 }
 for(const [key,f] of Object.entries(fights)){
  const k=Number(key),here=id=>live(id)&&w.players[id].k===k&&(f.mob||!safe(w.players[id]))
  f.left=f.left.filter(here)
  f.right=f.right.filter(id=>f.mob?w.tiles[k].m.some(m=>m.id===id&&m.h):here(id))
  if(!f.mob&&!pvp(k)||!f.left.length||!f.right.length){
   delete fights[k]
   for(const id of f.left.concat(f.mob?[]:f.right))w.players[id].q=null
  }
 }
}
// Packs share a home tile. Exclude the full 7x7 square around each home.
const wildlife=Object.freeze({radius:3,initial:12,interval:30000,chance:.35,lifetime:25*60000,cap:48})
function separated(a,b){
 const [x,y]=coords[a],[u,v]=coords[b]
 return Math.max(Math.abs(x-u),Math.abs(y-v))>wildlife.radius
}
function expire(w,now){
 w.tiles.forEach((t,k)=>{
  if(!t.m.length)return
  if(w.fights?.[k]?.mob)t.last=now
  else if(now-t.last>=wildlife.lifetime)t.m=[]
 })
}
function populate(w,now,roll=Math.random){
 const first=w.nextWildlife==null
 if(!first&&now<w.nextWildlife)return
 w.nextWildlife=now+wildlife.interval
 if(!first&&roll()>=wildlife.chance)return
 const blocked=new Set(Object.values(w.players).map(p=>p.k))
 const homes=[]
 let count=0
 // Preserve active fights while retiring conflicting pre-update packs.
 for(const k of Object.keys(w.fights||{}).map(Number)){
  if(w.tiles[k].m.length)homes.push(k)
 }
 w.tiles.forEach((t,k)=>{
  if(!t.m.length)return
  if(!w.fights?.[k]){
   if(first&&(!depth(k)||gates.includes(k)||homes.some(h=>!separated(k,h)))){
    t.m=[];return
   }
   homes.push(k)
  }
  count+=t.m.length
 })
 const attempts=first?wildlife.initial-homes.length:1
 for(let a=0;a<attempts&&count<wildlife.cap;a++){
  const free=[]
  w.tiles.forEach((t,k)=>{
   if(depth(k)&&!gates.includes(k)&&!blocked.has(k)&&!w.fights?.[k]&&!t.m.length&&!t.loot.length&&now>=t.next&&homes.every(h=>separated(k,h)))free.push(k)
  })
  if(!free.length)return
  const k=free[Math.floor(roll()*free.length)],t=w.tiles[k],d=depth(k)
  const size=Math.min(wildlife.cap-count,1+Math.floor(roll()*d))
  const hp=[0,9,15,22,32][d]
  for(let i=0;i<size;i++)t.m.push({id:++w.id,h:hp,max:hp,name:['','Slime','Wolf','Wraith','Ogre'][d],d:2*d+1})
  count+=size;homes.push(k);t.last=now
 }
}
function enterTile(w,id,k,now){
 const tile=w.tiles[k]
 if(!w.fights||w.fights[k]||!depth(k)||!tile.m.length)return
 const left=[...team(w,id)]
 w.fights[k]={left,right:tile.m.slice(0,4).map(m=>m.id),mob:true,due:w.turn+2}
 tile.last=now
 for(const member of left)w.players[member].q=null
}
function allowed(w,p,a,i){
 const f=w.fights?.[p.k],t=team(w,p.id)
 if(['move','run','fight','bank'].includes(a)&&p.id!==t[0])return false
 if(!f){
  if(a==='fight')return pvp(p.k)&&!safe(w.players[i])&&!t.includes(i)&&!!w.players[i]?.h&&w.players[i].k===p.k
  return !['hit','skill','parry','run'].includes(a)
 }
 if(a==='loot')return false
 if(!fighter(f,p.id))return a==='move'||a==='wait'
 if(['hit','skill','parry'].includes(a))return enemies(f,p.id).includes(i)
 return a==='run'||a==='wait'
}
function pulse(w,now=Date.now(),roll=Math.random){
 encounters(w)
 expire(w,now)
 for(const p of Object.values(w.players)){
  if(p.h&&p.q?.a==='fight'&&allowed(w,p,'fight',p.q.i)){
   p.pvpSafe=false
   const eligible=id=>!safe(w.players[id])
   const left=team(w,p.id).filter(eligible),right=team(w,p.q.i).filter(eligible)
   // Separate protected spectators so party movement cannot pull fighters away.
   const participants=new Set([...left,...right])
   w.teams=(w.teams||[]).flatMap(group=>group.some(id=>participants.has(id))
    ? [group.filter(eligible),group.filter(id=>!eligible(id))] : [group]).filter(group=>group.length>1)
   w.fights[p.k]={left,right,mob:false,due:w.turn+3}
   for(const id of left.concat(right))w.players[id].q=null
  }
 }
 const waiting=new Set()
 for(const f of Object.values(w.fights)){
  if(f.ends ? now<f.ends : f.due>w.turn+1){
   for(const id of f.left.concat(f.mob?[]:f.right))waiting.add(id)
  }else {f.due=w.turn+3;f.round=(f.round||0)+1;delete f.ends}
 }
 step(w,now,roll,waiting)
 encounters(w)
 populate(w,now,roll)
}
function resolveBattle(w,k,now,roll=Math.random){
 const f=w.fights[k]
 const waiting=new Set(Object.values(w.players).filter(p=>!fighter(f,p.id)).map(p=>p.id))
 step(w,now,roll,waiting,k)
 if(f.mob)w.tiles[k].last=now
 f.round=(f.round||0)+1
 f.ends=now+10000
 f.due=w.turn+2
 encounters(w)
}
const moves={
 Slime:['Splatter','Bubble Up','Gel Shield'],
 Wolf:['Bite','Howl','Sidestep'],
 Wraith:['Soul Touch','Gather Gloom','Phase'],
 Ogre:['Club Smash','Enrage','Brace']
}
function monsterAction(m,state){
 const [attack,buff,guard]=moves[m.name]||moves.Slime
 state.turn=(state.turn||0)+1
 if(state.prepare){
  state.prepare=false
  if(!state.power){state.power=Math.ceil(m.d/2);state.last=buff;return 0}
  state.shield=true;state.last=guard;return 0
 }
 if(!state.power&&!state.shield&&state.turn%4===3){
  state.shield=true;state.last=guard;return 0
 }
 if(!state.power&&state.turn%5===0){
  state.power=Math.ceil(m.d/2);state.last=buff;return 0
 }
 const damage=m.d+(state.power||0)
 state.power=0;state.last=attack
 return damage
}
function fall(w,p,now,foe=null){
 const bag=p.bag.concat(p.eq.filter(i=>i!=null))
 // Preserve a private snapshot even after the ground pile is looted.
 p.death={foe,items:bag.slice(),expires:now+300000}
 w.tiles[p.k].loot.push({bag,body:true,end:p.death.expires})
 ground(w,p.k)
 p.h=0;p.q=null;p.bag=[];p.eq.fill(null)
 log(p,foe?'Fallen. Your body lasts five minutes.':'You fell after five minutes offline.')
}
function step(w,now=Date.now(),roll=Math.random,waiting=new Set(),onlyTile=null){
 if(onlyTile===null)w.turn++
 let ps=Object.values(w.players).filter(p=>p.h>0).sort((a,b)=>stats(b).dex-stats(a).dex)
 function drop(k,bag,body=false){w.tiles[k].loot.push({bag,body,end:now+300000});ground(w,k)}
 function hit(t,d,attacker){
 t.h=Math.max(0,t.h-Math.max(1,d-stats(t).arm))
 if(!t.h)fall(w,t,now,attacker.username||attacker.name||"A ranger")
 }
 if(onlyTile===null)for(const t of w.tiles)t.loot=t.loot.filter(l=>l.end>now)
 // Count only resolving combat rounds, before step consumes the queued actions.
 const disengage=[]
 for(const [key,f] of Object.entries(w.fights||{})){
  if(f.mob||onlyTile!==null&&Number(key)!==onlyTile)continue
  const ids=f.left.concat(f.right)
  if(ids.some(id=>waiting.has(id)))continue
  const active=ids.some(id=>w.players[id]?.q)
  f.idleRounds=active?0:(f.idleRounds||0)+1
  if(f.idleRounds>=3)disengage.push(key)
 }
 const guards=new Set(), events=[]
 function schedule(x,k,q){
  delete x.credit // Retire bonus actions from older saves.
  if(x.stun){
   x.stun=0
   if(x.eq)log(x,'Stun consumed this move.')
   return
  }
  events.push({x,k,q,dex:x.eq?stats(x).dex:5})
 }
 function block(defender,attacker){
  if(!guards.delete(defender))return false
  attacker.stun=1
  log(defender,'Parried! Attack canceled. Attacker stunned for one move.')
  if(attacker.eq)log(attacker,'Parried! Stunned for your next move.')
  return true
 }
 for(let p of ps){
  if(waiting.has(p.id))continue
  const q=p.q&&(!w.fights||allowed(w,p,p.q.a,p.q.i))?p.q:{}, t=w.tiles[p.k]
  p.q=null
  if(!p.stun&&q.a==='parry'){
   const foe=t.m.find(x=>x.id===q.i)||ps.find(x=>x!==p&&x.k===p.k&&pvp(p.k)&&!safe(x)&&x.id===q.i)
   if(foe&&p.m>0)guards.add(p)
   else log(p,'Parry needs mana and a nearby enemy.')
  }
  schedule(p,p.k,q)
 }
 w.tiles.forEach((t,k)=>{
  const f=w.fights?.[k]
  if(onlyTile!==null&&k!==onlyTile)return
  if(!ps.some(p=>p.k===k))return
  if(f?.mob&&!waiting.has(f.left[0])){
   const parries=f.left.filter(id=>guards.has(w.players[id]))
   const repeat=parries.some(id=>f.parries?.includes(id))
   f.parries=parries
   f.tactics??={}
   for(const id of f.right){
    const state=f.tactics[id]??={}
    if(repeat)state.prepare=true
    if(t.m.find(m=>m.id===id)?.stun)state.last='Stunned'
   }
  }
  for(const x of t.m)if(!w.fights||(f?.mob&&f.right.includes(x.id)&&!waiting.has(f.left[0])))schedule(x,k,null)
 })
 events.sort((a,b)=>b.dex-a.dex)

 for(const {x:p,k,q} of events){
  if(!p.h)continue
  if(!q){
   const victim=ps.find(o=>o.k===k&&(!w.fights||w.fights[k]?.left.includes(o.id))&&o.h&&w.players[o.id]===o)
   if(victim){
    const state=w.fights?.[k]?.tactics?.[p.id]
    const damage=state?monsterAction(p,state):p.d
    if(damage&&!block(victim,p))hit(victim,damage,p)
   }
   continue
  }
  if(p.k!==k||w.players[p.id]!==p)continue
  const s=stats(p),t=w.tiles[k],a=q.a,i=q.i

 if(a==='move'&&near(k,i)){
 if(runOdds(w,p)!==null)log(p,'Use Run to leave combat.')
 else {
  for(const id of team(w,p.id)){const o=w.players[id];o.prev=k;o.k=i;o.prep=false;checkProtection(o)}
  enterTile(w,p.id,i,now)
 }
 }
 if(a==='run'){
 const chance=runOdds(w,p)
 if(chance===null)log(p,'No enemies left. Move normally.')
 else if(p.m<10)log(p,'Need 10 mana.')
 else {
  p.m-=10
  if(roll()<chance/100){const dest=p.prev??36;for(const id of team(w,p.id)){const o=w.players[id];o.prev=k;o.k=dest;checkProtection(o);log(o,'Escaped.')}}
  else log(p,'Escape failed. Lost this move.')
 }
 }
 if(a==='loot'&&!w.fights?.[k]&&p.bag.length<20){
  const entry=ground(w,k).find(drop=>drop.id===i)
  if(!entry)continue
  const pile=t.loot.find(l=>l.ids.includes(i)),index=pile.ids.indexOf(i)
  pile.ids.splice(index,1)
  p.bag.push(...pile.bag.splice(index,1))
  t.loot=t.loot.filter(l=>l.body||l.bag.length)
  log(p,'Picked up '+items[entry.item][0]+'.')
 }
 if(a==='bank'&&gates.includes(k)&&!t.m.length){
 const group=team(w,p.id).map(id=>w.players[id])
 const stash=o=>o.vault.concat(o.bag,o.eq.filter(x=>x!=null))
 if(group.every(o=>stash(o).length<=100)){
  for(const o of group)log(spawn(w,o.id,stash(o)),'Extracted safely.')
  continue
 }
 log(p,'Vault too full.')
 }
 if(a==='hit'||a==='skill'){
 let mob=t.m.find(x=>x.id===i),target=ps.find(x=>w.players[x.id]===x&&x.id===i&&x!==p&&x.k===k&&pvp(k)&&!safe(x))
 let cost=a==='hit'?2:5
 if(a==='skill'&&p.eq[0]!==0)continue
 if(!(mob||target)?.h){log(p,'Target unavailable.');continue}
 if(p.m<cost){log(p,'Out of mana.');continue}
 if(target&&block(target,p))continue
 p.m-=cost;let d=s.pow*(cost===5?2:1)
 p.h=Math.min(s.hp,p.h+s.heal)
 if(target)hit(target,d,p)
 else for(let x of s.storm?t.m.filter(x=>!w.fights||w.fights[k]?.right.includes(x.id)):[mob]){
 const state=w.fights?.[k]?.tactics?.[x.id]
 const damage=state?.shield?Math.ceil(d/2):d
 if(state)state.shield=false
 x.h=Math.max(0,x.h-damage)
 if(!x.h){let n=Math.floor(Math.random()*items.length);drop(k,[n]);log(p,x.name+' dropped '+items[n][0]);t.m.splice(t.m.indexOf(x),1);t.next=now+60000}
 }
 }
 if(p.k!==k)p.prev=k
 }
 for(const p of guards){
  if(!p.h)continue
  p.m=0
  p.stun=1
  log(p,'Parry missed. Mana drained. Stunned for one move.')
 }
 for(const p of ps){
 if(waiting.has(p.id)||!p.h||w.players[p.id]!==p)continue
 const s=stats(p)
 p.m=Math.min(s.mana,p.m+s.mana/10)
 }
 // Finish the third round normally before unlocking movement and loot.
 for(const key of disengage)delete w.fights[key]
}
return {moves,fall,safe,checkProtection,ground,transfer,pvp,resolveBattle,wildlife,expire,populate,separated,party,team,enemies,allowed,fighter,pulse,encounters,size,coords,at,offset,label,expand,escapeChance,runOdds,world,spawn,step,gear,stats,items,slots,depth,near,gates}
})()
if(typeof module!=='undefined')module.exports=Game

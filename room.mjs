import G from './dist/game.js'

export function expandRoom(r){ G.expand(r.world);for(const p of Object.values(r.world.players)){
 p.pvpSafe??=p.k===36
 p.prep??=p.k===36&&p.prev==null
 G.checkProtection(p)
}
r.world.tiles.forEach((t,k)=>{if(t.loot.some(l=>!l.ids))G.ground(r.world,k)}) }

export function prepareWorld(r,now=Date.now()){
 G.expire(r.world,now)
 G.populate(r.world,now)
}

export function createRoom() {
  return {world:G.world(), users:{}, departing:{}, pending:{}, next:0, deadline:0}
}

export function join(r,uid,save={}) {
  if(r.world.idle)delete r.world.idle[r.users[uid]]
  delete r.departing[uid]
  if (r.users[uid]) return r.users[uid]
  if (r.pending[uid] && r.pending[uid].revision >= (save?.revision ?? 0)) save=r.pending[uid]
  const id=r.users[uid]=--r.next
  const p=G.spawn(r.world,id)
  Object.assign(p,{revision:0,extractions:0},save,{id,q:null})
  if (!p.eq) p.eq=Array(12).fill(null)
 if(save?.pvpSafe==null)p.pvpSafe=p.k===36&&p.prev==null
 if(save?.prep==null)p.prep=p.k===36&&p.prev==null
 G.checkProtection(p)
  G.encounters(r.world)
  return id
}

// The world and pending saves share one durable commit. A retry can never
// overwrite a newer PostgreSQL revision, even after Worker interruption.
function checkpoint(r,uid) {
  if(r.expired?.[uid])return
  const p=r.world.players[r.users[uid]]
  p.revision++
  r.pending[uid]=structuredClone({...p,q:null})
}

export const idleLimit=300000
export function leave(r,uid,now=Date.now()){
 const id=r.users[uid],w=r.world
 if(!id||typeof r.departing[uid]==='number')return
 r.departing[uid]=now+idleLimit
 w.idle??={}
 w.idle[id]=true
 const p=w.players[id]
 p.q=null
 // Locked encounter membership is independent of the travel party.
 w.teams=(w.teams||[]).map(t=>t.filter(i=>i!==id)).filter(t=>t.length>1)
 for(const [to,from] of Object.entries(w.invites||{}))if(+to===id||from===id)delete w.invites[to]
 const f=w.fights?.[p.k]
 if(G.fighter(f,id)&&humans(f).some(i=>w.players[i].q)&&ready(w,f))resolve(r,p.k,now,Math.random)
}
export function removeIdle(r,now){
 let changed=false
 const w=r.world
 for(const [uid,until] of Object.entries(r.departing)){
  const id=r.users[uid],p=w.players[id]
  if(!p||p.h&&until>now)continue
  if(p.h){
   p.h=0;p.q=null
   w.tiles[p.k].loot.push({bag:p.bag.concat(p.eq.filter(i=>i!=null)),body:true,end:now+300000})
   p.bag=[];p.eq.fill(null)
   p.log=['You fell after five minutes offline.',...p.log].slice(0,5)
  }
  if(!r.expired?.[uid])checkpoint(r,uid)
  else {delete r.expired[uid];delete r.pending[uid]}
  delete r.users[uid];delete r.departing[uid];delete w.players[id]
  if(w.idle)delete w.idle[id]
  changed=true
 }
 if(changed)G.encounters(w)
 return changed
}
export function act(r,uid,msg) {
  const w=r.world, id=r.users[uid], p=w.players[id]
  if (!p || r.departing[uid] || msg?.turn!==w.turn) return false
  const {a,i=0}=msg
  if (!Number.isSafeInteger(i)) return false
  if (a==='reset' && !p.h) {
    Object.assign(G.spawn(w,id,p.vault),{revision:p.revision,extractions:p.extractions,username:p.username})
    checkpoint(r,uid)
    return true
  }
  if (!p.h) return false
  if(a==='deploy'&&p.prep){
    p.prep=false
    checkpoint(r,uid)
    return true
  }
  if(a==='cancelMove'){
    if(p.q?.a!=='move'||p.q.i!==i)return false
    p.q=null
    return true
  }
  if(a==='transfer'){
    if(!G.transfer(p,msg))return false
    checkpoint(r,uid)
    return true
  }
  if (['equip','take','store','off'].includes(a)) {
    const before=JSON.stringify(p)
    G.gear(p,a,i)
    if (JSON.stringify(p)===before) return false
    checkpoint(r,uid)
    return true
  }
  if(['invite','accept','decline','leaveParty'].includes(a))return G.party(w,p,a,i)
  if (p.stun || !['fight','move','hit','parry','skill','run','wait','bank','loot'].includes(a)) return false
  if (a==='move' && !G.near(p.k,i)) return false
  if(!G.allowed(w,p,a,i))return false
  if(a==='loot'){
    const drop=G.ground(w,p.k).find(d=>!i||d.id===i)
    if(!drop||p.bag.length>=20||w.fights?.[p.k])return false
    p.q={a,i:drop.id}
    return true
  }
  if(p.prep){
    p.prep=false
    checkpoint(r,uid)
  }
  if(a==='fight'&&G.safe(p)){
    p.pvpSafe=false
    checkpoint(r,uid)
  }
  p.q={a,i}
  return true
}

function humans(f){return f.mob?f.left:f.left.concat(f.right)}
function ready(w,f){return humans(f).every(id=>w.idle?.[id]||w.players[id].stun||w.players[id].q)}
function resolve(r,k,now,roll){
 const w=r.world,ids=humans(w.fights[k])
 G.resolveBattle(w,k,now,roll)
 for(const [uid,id] of Object.entries(r.users))if(ids.includes(id))checkpoint(r,uid)
}

// Process only this fight. The world clock and other combat queues stay untouched.
export function submit(r,uid,msg,now=Date.now(),roll=Math.random){
 const w=r.world,p=w.players[r.users[uid]],k=p?.k,f=w.fights?.[k]
 const fighting=G.fighter(f,p?.id)
 if(fighting&&(msg?.round??0)!==(f.round??0))return false
 if(!act(r,uid,msg))return false
 if(fighting&&['hit','skill','parry','run','wait'].includes(msg.a)&&
    ready(w,f)){
  resolve(r,k,now,roll)
 }
 return true
}
export function expireRounds(r,now){
 let changed=false
 for(const [key,f] of Object.entries(r.world.fights||{})){
  if(f.ends&&f.ends<=now){resolve(r,Number(key),now);changed=true}
 }
 return changed
}

export function tick(r,now=Date.now(),roll=Math.random) {
  removeIdle(r,now)
  const w=r.world, prior={...w.players}
  const before=Object.fromEntries(Object.entries(prior).map(([id,p])=>[id,JSON.stringify({...p,q:null})]))
  G.pulse(w,now,roll)
  for(const f of Object.values(w.fights))f.ends??=now+(f.due-w.turn)*5000
  for (const [uid,id] of Object.entries(r.users)) {
    const p=w.players[id]
    // Successful extraction replaces the old character in G.step.
    if (p!==prior[id]) {
      p.username=prior[id].username
      p.extractions=prior[id].extractions+1
      p.revision=prior[id].revision
    }
    if (JSON.stringify({...p,q:null})!==before[id]) checkpoint(r,uid)
  }
  removeIdle(r,now)
  G.encounters(w)
}

export function view(r,uid,left=5000) {
  const id=r.users[uid], players={}
  if (!id||r.departing[uid]) return null
  const w=r.world,center=w.players[id].k
  const visible=new Set()
  for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){
    const k=G.offset(center,x,y)
    if(k!=null)visible.add(k)
  }
  for (const p of Object.values(w.players)) {
    if(!visible.has(p.k))continue
    players[p.id]=p.id===id ? structuredClone(p) :
      {id:p.id,pvpSafe:G.safe(p),idle:!!r.world.idle?.[p.id],username:p.username,appearance:p.eq.slice(0,7),k:p.k,h:p.h,stun:p.stun,max:G.stats(p).hp,dex:G.stats(p).dex}
  }
  if(!w.players[id].prep||center!==36)delete players[id].vault
  // The atlas is drawn from fixed geography. Send only the local square.
  const tiles={},fights={}
  for(const k of visible){
    const t=w.tiles[k]
    tiles[k]={
      m:t.m.map(({id,name,h,max,stun})=>({id,name,h,max,stun})),
      loot:t.loot.map(l=>({bag:Array(l.bag.length).fill(null)}))
    }
    if(w.fights?.[k])fights[k]=w.fights[k]
    else if(k===center)tiles[k].ground=G.ground(w,k)
  }
  const teams=(w.teams||[]).map(t=>t.filter(i=>players[i])).filter(t=>t.length>1)
  const from=w.invites?.[id]
  return {world:{teams,invite:players[from]?from:undefined,fights,turn:w.turn,players,tiles},id,left,saving:!!r.pending[uid]}
}

// Guest identity leases are private to the room, never part of a world view.
export const grace=180000
export function trackGuests(r,connected,now){
 for(const [uid,g] of Object.entries(r.guests||{})){
  if(connected.has(uid)&&!g.claimed)g.until=0
  else if(!g.until)g.until=now+grace
 }
}
export function transferGuest(r,source,dest,save,now){
 const guest=r.guests?.[source]
 if(!guest||guest.claimed||guest.until&&guest.until<=now||r.users[dest]||r.pending[dest]||save?.revision!==0||save?.k!=null||save?.bag?.length||save?.vault?.length||save?.eq?.some(x=>x!=null))return false
 const seat=r.users[source]
 const p=seat?r.world.players[seat]:r.pending[source]||guest.snapshot
 if(!p)return false
 if(seat){
  r.users[dest]=seat
  delete r.users[source]
  delete r.departing[source]
  if(r.world.idle)delete r.world.idle[seat]
 }
 r.pending[dest]=structuredClone({...p,q:null,revision:Math.max(1,p.revision+1)})
 if(seat)p.revision=r.pending[dest].revision
 delete r.pending[source]
 guest.claimed=true
 guest.until=now
 return true
}

import G from './dist/game.js'

export function expandRoom(r){ G.expand(r.world) }

export function createRoom() {
  return {world:G.world(), users:{}, departing:{}, pending:{}, next:0, deadline:0}
}

export function join(r,uid,save={}) {
  delete r.departing[uid]
  if (r.users[uid]) return r.users[uid]
  if (r.pending[uid] && r.pending[uid].revision >= (save?.revision ?? 0)) save=r.pending[uid]
  const id=r.users[uid]=--r.next
  const p=G.spawn(r.world,id)
  Object.assign(p,{revision:0,extractions:0},save,{id,q:null})
  if (!p.eq) p.eq=Array(12).fill(null)
  G.encounters(r.world)
  return id
}

// The world and pending saves share one durable commit. A retry can never
// overwrite a newer PostgreSQL revision, even after Worker interruption.
function checkpoint(r,uid) {
  const p=r.world.players[r.users[uid]]
  p.revision++
  r.pending[uid]=structuredClone({...p,q:null})
}

export function leave(r,uid) {
  if (r.users[uid]) r.departing[uid]=true
}

export function act(r,uid,msg) {
  const w=r.world, id=r.users[uid], p=w.players[id]
  if (!p || r.departing[uid] || msg?.turn!==w.turn) return false
  const {a,i=0}=msg
  if (!Number.isSafeInteger(i)) return false
  if (a==='reset' && !p.h) {
    Object.assign(G.spawn(w,id,p.vault),{revision:p.revision,extractions:p.extractions})
    checkpoint(r,uid)
    return true
  }
  if (!p.h) return false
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
  p.q={a,i}
  return true
}

export function tick(r,now=Date.now(),roll=Math.random) {
  const w=r.world, prior={...w.players}
  const before=Object.fromEntries(Object.entries(prior).map(([id,p])=>[id,JSON.stringify({...p,q:null})]))
  G.pulse(w,now,roll)
  for (const [uid,id] of Object.entries(r.users)) {
    const p=w.players[id]
    // Successful extraction replaces the old character in G.step.
    if (p!==prior[id]) {
      p.extractions=prior[id].extractions+1
      p.revision=prior[id].revision
    }
    if (JSON.stringify({...p,q:null})!==before[id]) checkpoint(r,uid)
    if (r.departing[uid] && !(G.fighter(w.fights[p.k],id) && w.fights[p.k].due===w.turn+1 && p.h)) {
      delete r.users[uid]
      delete r.departing[uid]
      delete w.players[id]
    }
  }
  G.encounters(w)
}

export function view(r,uid,left=5000) {
  const id=r.users[uid], players={}
  if (!id) return null
  for (const p of Object.values(r.world.players)) {
    players[p.id]=p.id===id ? structuredClone(p) :
      {id:p.id,k:p.k,h:p.h,stun:p.stun,max:G.stats(p).hp,dex:G.stats(p).dex}
  }
  // The map shows monster and loot counts. Never reveal uncollected items.
  const tiles=r.world.tiles.map(t=>({
    m:t.m.map(({id,name,h,max,stun})=>({id,name,h,max,stun})),
    loot:t.loot.map(l=>({bag:Array(l.bag.length).fill(null)}))
  }))
  return {world:{teams:r.world.teams,invite:r.world.invites?.[id],fights:r.world.fights,turn:r.world.turn,players,tiles},id,left,saving:!!r.pending[uid]}
}

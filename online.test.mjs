import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import G from './dist/game.js'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { removeIdle,submit,expireRounds,transferGuest,trackGuests,createRoom, join, act, tick, view, leave } from './room.mjs'

const A = 'ce60d369-5283-43fe-b8a0-befc12a116ee'
const B = '7d573196-2744-4bcb-92aa-171bf16499d1'
const now = 1800000000000
const fresh = () => ({revision: 0, extractions: 0, bag: [], eq: null, vault: []})
const player = (r, user) => r.world.players[r.users[user]]
const send = (r, user, a, i = 0) => act(r, user, {a, i, turn: r.world.turn})

function pair(tile = 38) {
  const r = createRoom()
  const a = join(r, A, fresh())
  const b = join(r, B, fresh())
  assert.ok(a < 0 && b < 0 && a !== b)
  // Keep this tile clear of randomly spawning mobs during a duel.
  r.world.tiles[tile].next = now + 60000
  player(r, A).k = player(r, B).k = tile
  // Fixtures start halfway through a ten-second combat round.
  r.world.fights=tile===36?{}:{[tile]:{left:[a],right:[b],mob:false,due:1}}
  return r
}

test('a shared tile exposes targets without private gear, logs or account IDs', () => {
  const r = pair()
  const b = player(r, B)
  b.eq[6] = 6
  b.vault = [10]
  b.bag = [4]
  b.log = ['private note']
  r.world.tiles[38].loot.push({bag: [5, 8], end: now + 300000})
  send(r, B, 'hit', r.users[A])
  const wire = JSON.stringify(view(r, A, 3210))
  const {world, id, left} = JSON.parse(wire)
  assert.equal(id, r.users[A])
  assert.equal(left, 3210)
  assert.deepEqual(world.players[id].vault, undefined)
  assert.deepEqual(world.tiles[38].loot[0].bag, [null, null])
  const other = world.players[b.id]
  assert.equal(other.k, 38)
  assert.equal(other.dex, 10)
  for (const field of ['vault', 'bag', 'log', 'eq', 'q', 'revision', 'extractions']) {
    assert.ok(!(field in other), field)
  }
  for (const secret of [A, B, 'private note']) assert.ok(!wire.includes(secret))
  assert.deepEqual(view(r, B).world.players[b.id].vault, undefined)
})

test('only current-turn intents apply, scoped to the authenticated user', () => {
  const r = pair(36)
  const turn = r.world.turn
  const a = player(r, A)
  const b = player(r, B)
  b.vault = [5]
  assert.equal(send(r, A, 'reset'), false)
  assert.equal(send(r, A, 'award', 8), false)
  assert.equal(send(r, A, 'move', 37.5), false)
  assert.equal(act(r, A, {a: 'move', i: 37, turn: turn + 1}), false)
  act(r, A, {a: 'take', i: 0, turn, id: b.id, user: B, vault: [9], h: 999})
  assert.deepEqual(b.vault, [5])
  assert.deepEqual(a.bag, [])
  assert.equal(a.h, 50)
  send(r, A, 'move', 40)
  send(r, B, 'hit', a.id)
  tick(r, now)
  assert.equal(player(r, A).k, 36)
  assert.equal(player(r, A).h, 50)
  assert.equal(r.world.turn, turn + 1)
  assert.equal(act(r, B, {a: 'take', i: 0, turn}), false)
  assert.deepEqual(player(r, B).vault, [5])
})

test('target choice survives reconnect and a repeated intent still hits only once', () => {
  let r = pair()
  const a = player(r, A)
  const b = player(r, B)
  const t = r.world.tiles[a.k]
  t.last = now
  t.m.push({id: ++r.world.id, name: 'Slime', h: 9, max: 9, d: 3, stun: 1})
  assert.equal(send(r, A, 'hit', b.id), true)
  send(r, A, 'hit', b.id)
  // Rehydrate the stored world before resolving the queued action.
  r = structuredClone(r)
  assert.equal(join(r, A, fresh()), a.id)
  assert.equal(Object.keys(r.world.players).length, 2)
  tick(r, now)
  assert.equal(player(r, B).h, 46)
  assert.equal(r.world.tiles[a.k].m[0].h, 9)
  assert.equal(send(r, A, 'hit', t.m[0].id),false)
  send(r,A,'hit',b.id)
  tick(r, now + 5000)
  assert.equal(r.world.tiles[a.k].m[0].h, 9)
  tick(r, now + 10000)
  assert.equal(r.world.tiles[a.k].m[0].h, 9)
  assert.equal(player(r, B).h, 42)
})

test('initiative resolves a contested drop once, even on replay', () => {
  const r = pair(36)
  player(r, B).eq[6] = 6
  r.world.tiles[36].loot.push({bag: [7], body: false, end: now + 300000})
  for (const time of [now, now + 5000]) {
    send(r, A, 'loot')
    send(r, B, 'loot')
    tick(r, time)
  }
  assert.deepEqual(player(r, A).bag, [])
  assert.deepEqual(player(r, B).bag, [7])
  assert.equal(r.world.tiles[36].loot.length, 0)
})

test('death drops carried items only, and a new run keeps the vault', () => {
  const r = pair()
  const b = player(r, B)
  b.h = 4
  b.bag = [1]
  b.eq[0] = 0
  b.vault = [10]
  player(r, A).eq[6] = 6
  send(r, B, 'hit', r.users[A])
  send(r, A, 'hit', b.id)
  tick(r, now)
  assert.equal(player(r, A).h, 50)
  assert.equal(player(r, B).h, 0)
  assert.deepEqual(r.world.tiles[38].loot[0].bag, [1, 0])
  const death = r.pending[B]
  assert.equal(death.h, 0)
  assert.deepEqual(death.death.items,[1,0])
  assert(!view(r,A).world.players[b.id].death)
  r.world.tiles[38].loot[0].bag.pop()
  assert.deepEqual(view(r,B).world.players[b.id].death.items,[1,0])
  assert.deepEqual(death.bag, [])
  assert.equal(send(r, B, 'reset'), true)
  assert.ok(r.pending[B].revision > death.revision)
  assert(!player(r,B).death)
  assert.equal(player(r, B).k, 36)
  assert.deepEqual(player(r, B).bag, [])
  assert.deepEqual(player(r, B).vault, [10])
})

test('a disconnected fighter stays idle and vulnerable until reconnect', () => {
  const r = pair()
  const target = r.users[B]
  send(r, A, 'hit', target)
  leave(r, B,now)
  assert.equal(send(r, B, 'parry', r.users[A]), false)
  tick(r, now)
  assert.equal(view(r, B), null)
  assert.equal(r.pending[B].h, 46)
  assert.equal(r.world.players[target].h,46)
  assert.equal(send(r, B, 'run'), false)
  join(r, B, fresh())
  assert.equal(player(r, B).h, 46)
  tick(r, now + 5000)
  assert.equal(player(r, B).h, 46)
})

test('extraction is durable across disconnect and stale database reads', () => {
  const r = pair(20)
  player(r,B).k=36
  r.world.fights={}
  const a = player(r, A)
  a.bag = [0]
  a.eq[3] = 3
  a.vault = [2]
  send(r, A, 'bank')
  tick(r, now)
  const saved = player(r, A)
  assert.equal(saved.k, 36)
  assert.deepEqual(saved.vault, [2, 0, 3])
  assert.equal(saved.extractions, 1)
  leave(r, A,now)
  tick(r, now + 5000)
  assert.ok(r.pending[A].revision > 0)
  const cold = createRoom()
  join(cold, A, structuredClone(r.pending[A]))
  join(r, A, fresh())
  for (const restored of [r, cold]) {
    assert.deepEqual(player(restored, A).vault, [2, 0, 3])
    assert.deepEqual(player(restored, A).bag, [])
    assert.equal(player(restored, A).extractions, 1)
    assert.ok(player(restored, A).eq.every(item => item === null))
  }
})

test('spectator cannot attack, loot or interrupt a mob duel but can leave',()=>{
 const r=pair(37)
 const a=player(r,A), b=player(r,B)
 const t=r.world.tiles[37]
 t.m=[{id:1,h:9,d:3},{id:2,h:9,d:9}]
 r.world.fights[37]={left:[a.id],right:[1],mob:true,due:2}
 assert.equal(send(r,B,'hit',a.id),false)
 assert.equal(send(r,B,'hit',1),false)
 assert.equal(send(r,B,'loot'),false)
 assert.equal(send(r,A,'hit',2),false)
 assert(send(r,A,'hit',1))
 tick(r,now)
 assert.equal(a.h,50)
 tick(r,now+5000)
 assert.deepEqual([a.h,b.h,t.m[0].h,t.m[1].h],[48,50,4,9])
 assert(send(r,B,'move',36))
 tick(r,now+10000)
 assert.equal(b.k,36)
})

test('four players travel together, fight one locked side, and exclude a fifth',()=>{
 const r=createRoom(),ids=[]
 for(let n=0;n<6;n++)ids.push(join(r,'u'+n))
 for(let n=1;n<=4;n++){
  assert.equal(send(r,'u0','invite',ids[n]),n<4)
  assert.equal(send(r,'u'+n,'accept',ids[0]),n<4)
 }
 assert.equal(send(r,'u1','move',37),false)
 r.world.tiles[37].next=now+60000
 for(const n of [0,4,5])assert(send(r,'u'+n,'move',37))
 tick(r,now)
 assert(ids.every(id=>r.world.players[id].k===37))
  assert(!send(r,'u0','fight',ids[4]))
  for(const n of [0,4,5])assert(send(r,'u'+n,'move',38))
  tick(r,now+5000)
 assert(!send(r,'u0','fight',ids[2]))
 assert(send(r,'u0','fight',ids[4]))
 tick(r,now+5000)
 assert.deepEqual(r.world.fights[38].left,ids.slice(0,4))
 assert(!send(r,'u5','hit',ids[0]))
 assert(!send(r,'u1','leaveParty'))
 assert(send(r,'u2','hit',ids[4]))
 tick(r,now+10000)
 assert.equal(player(r,'u4').h,50)
 tick(r,now+15000)
 assert.equal(player(r,'u4').h,46)
})

test('two parties fight four on four while a ninth player watches',()=>{
 const r=createRoom(),ids=[]
 for(let i=0;i<9;i++)ids.push(join(r,'u'+i))
 for(const n of [0,4])for(let j=n+1;j<n+4;j++){
  assert(send(r,'u'+n,'invite',ids[j]))
  assert(send(r,'u'+j,'accept',ids[n]))
 }
 for(const id of ids)r.world.players[id].k=38
 assert(send(r,'u0','fight',ids[6]))
 tick(r,now)
 assert.equal(r.world.fights[38].right.length,4)
 assert(!send(r,'u8','hit',ids[0]))
 assert(!send(r,'u1','hit',ids[2]))
 assert(send(r,'u7','hit',ids[1]))
 tick(r,now+5000)
 assert.equal(player(r,'u1').h,50)
 tick(r,now+10000)
 assert.equal(player(r,'u1').h,46)
})

test('three minute grace is cancelled on reconnect and claim preserves the ranger',()=>{
 const r=createRoom()
 const seat=join(r,A)
 r.guests={[A]:{until:0}}
 player(r,A).bag=[2,3]
 trackGuests(r,new Set(),now)
 assert.equal(r.guests[A].until,now+180000)
 assert(!transferGuest(r,A,B,{revision:0},now+180000))
 trackGuests(r,new Set([A]),now+120000)
 assert.equal(r.guests[A].until,0)
 assert(!transferGuest(r,A,B,{revision:3},now+120000))
 assert(transferGuest(r,A,B,{revision:0},now+120000))
 assert.equal(r.users[B],seat)
 assert.deepEqual(r.pending[B].bag,[2,3])
 assert(!transferGuest(r,A,B,{revision:0},now+120000))
})

test('random pack placements on a fixed map respect safe tiles, cooldowns, occupied tiles and diagonal spacing',()=>{
 for(let seed=1;seed<=60;seed++){
  let state=seed
  const roll=()=>((state=state*16807%2147483647)/2147483647)
  const w=G.world()
  G.spawn(w,-1).k=37
  w.tiles[38].loot.push({bag:[1]})
  w.tiles[39].next=now+60000
  G.populate(w,now,roll)
  const homes=w.tiles.flatMap((t,k)=>t.m.length?[k]:[])
  assert.equal(homes.length,12)
  assert(w.tiles.reduce((n,t)=>n+t.m.length,0)<=48)
  for(const k of homes){
   assert(G.depth(k)&&!G.gates.includes(k)&&![37,38,39].includes(k))
   assert(w.tiles[k].m.length<=G.depth(k))
   for(const j of homes)if(k!==j)assert(G.separated(k,j))
  }
 }
 assert(!G.separated(G.at(1,1),G.at(4,4)))
 assert(G.separated(G.at(1,1),G.at(5,1)))
})
test('spawn chance rolls once per interval and never on a waiting player',()=>{
 const w=G.world(),p=G.spawn(w,-1)
 p.k=37;w.nextWildlife=now+30000
 G.pulse(w,now,()=>0)
 assert.equal(w.id,0)
 G.pulse(w,now+30000,()=>.35)
 assert.equal(w.id,0)
 G.pulse(w,now+35000,()=>0)
 assert.equal(w.id,0)
 G.pulse(w,now+60000,()=>0)
 assert.equal(w.id,1)
 assert.equal(w.tiles[37].m.length,0)
 assert.deepEqual(w.fights,{})
})
test('no ambush on login, idle, or spectator handoff, only actual entry',()=>{
 const r=createRoom(),w=r.world,t=w.tiles[37]
 w.nextWildlife=Infinity
 t.last=now;t.m=[{id:++w.id,h:9,d:3}]
 const a=join(r,A,{k:37}),b=join(r,B)
 tick(r,now)
 assert(!w.fights[37])
 assert(send(r,B,'move',37))
 tick(r,now+5000)
 assert.deepEqual(w.fights[37].left,[b])
 assert.equal(w.players[a].h,50)
 assert(send(r,B,'run'))
 tick(r,now+10000)
 tick(r,now+15000,()=>0)
 assert(!w.fights[37])
 assert.equal(w.players[b].k,36)
 tick(r,now+20000)
 assert(!w.fights[37])
})
test('idle packs expire after 25 minutes, active fights refresh the timer',()=>{
 const w=G.world(),p=G.spawn(w,-1),t=w.tiles[37]
 w.nextWildlife=Infinity;t.last=now;t.m=[{id:1,h:9,d:3}]
 G.expire(w,now+1499999);assert.equal(t.m.length,1)
 p.q={a:'move',i:37}
 G.pulse(w,now+1500000)
 assert.equal(t.m.length,0);assert(!w.fights[37])
 t.m=[{id:2,h:9,d:3}];w.fights[37]={mob:true,left:[-1],right:[2],due:3}
 G.expire(w,now+2000000);assert.equal(t.m.length,1)
 delete w.fights[37]
 G.expire(w,now+3500000);assert.equal(t.m.length,0)
})

test('both PvP choices resolve immediately without advancing movement or another fight',()=>{
 const r=pair(),w=r.world,a=player(r,A),b=player(r,B)
 const c=join(r,'c'),d=join(r,'d'),e=join(r,'e')
 w.players[c].q={a:'move',i:45}
 w.players[d].k=w.players[e].k=39
 w.fights[39]={left:[d],right:[e],mob:false,due:2}
 w.players[d].q={a:'hit',i:e}
 const hit={a:'hit',i:b.id,turn:0,round:0}
 assert(submit(r,A,hit,now))
 assert.equal(b.h,50)
 assert(submit(r,B,{...hit,i:a.id},now+30))
 assert.deepEqual([a.h,b.h,w.turn,w.players[c].k,w.players[e].h],[46,46,0,36,50])
 assert.equal(w.players[d].q.i,e)
 assert.equal(w.players[c].q.i,45)
 assert.equal(r.pending[A].h,46)
 assert(!submit(r,A,hit,now+40))
 assert.equal(w.fights[38].ends,now+10030)
 assert(!expireRounds(r,now+10029))
 assert(expireRounds(r,now+10030))
 assert.equal(w.turn,0)
})
test('solo PvE resolves instantly, then respects a fresh timeout across world ticks',()=>{
 const r=pair(),w=r.world,a=player(r,A),t=w.tiles[38]
 t.m=[{id:1,h:9,d:3}];t.last=now
 w.fights[38]={left:[a.id],right:[1],mob:true,due:2}
 assert(submit(r,A,{a:'hit',i:1,turn:0},now+1200))
 assert.deepEqual([a.h,t.m[0].h],[48,4])
 tick(r,now+5000);tick(r,now+10000)
 assert.equal(a.h,48)
 assert(expireRounds(r,now+11200))
 assert.equal(a.h,46)
 assert(submit(r,A,{a:'hit',i:1,turn:2,round:2},now+11300))
 assert(!w.fights[38])
 assert.equal(t.loot.length,1)
})
test('party readiness requires teammates but excludes stunned actors and spectators',()=>{
 const r=pair(),w=r.world,a=player(r,A),b=player(r,B)
 const c=join(r,'c'),d=join(r,'d')
 w.players[c].k=w.players[d].k=38
 w.fights[38].left.push(c)
 b.stun=1
 assert(submit(r,A,{a:'hit',i:b.id,turn:0},now))
 assert.equal(b.h,50)
 assert(submit(r,'c',{a:'wait',turn:0},now+30))
 assert.equal(b.h,46)
 assert.equal(b.stun,0)
})

test('idle death drops equipment once, keeps vault and cannot be delayed by repeated leave',()=>{
 const r=pair(36),a=player(r,A)
 a.bag=[1];a.eq[0]=0;a.vault=[7]
 send(r,A,'move',37)
 leave(r,A,now)
 leave(r,A,now+60000)
 tick(r,now+5000)
 assert.equal(a.k,36)
 assert.equal(view(r,B).world.players[a.id].idle,true)
 assert(!removeIdle(r,now+299999))
 assert(removeIdle(r,now+300000))
 assert(!removeIdle(r,now+300001))
 assert.deepEqual(r.world.tiles[36].loot.map(l=>l.bag),[[1,0]])
 assert.equal(r.pending[A].h,0)
 assert.deepEqual(r.pending[A].death.items,[1,0]);assert.equal(r.pending[A].death.foe,null)
 assert.deepEqual(r.pending[A].vault,[7])
 join(r,A,fresh());assert.equal(player(r,A).h,0)
})
test('idle players forfeit queued actions and do not block ready attackers',()=>{
 const r=pair(),a=player(r,A),b=player(r,B)
 send(r,B,'hit',a.id)
 leave(r,B,now)
 assert(submit(r,A,{a:'hit',i:b.id,turn:0},now+10))
 assert.deepEqual([a.h,b.h],[50,46])
 join(r,B,fresh())
 assert(!removeIdle(r,now+300001))
 assert.equal(player(r,B).h,46)
})

test('9 by 9 snapshots include the fourth diagonal and omit all distant activity',()=>{
 const r=createRoom(),w=r.world,id=join(r,A)
 const near=join(r,B),far=join(r,'far'),outside=join(r,'outside')
 const edge=G.at(16,16),hidden=G.at(17,12)
 w.players[id].k=G.at(12,12)
 w.players[near].k=edge
 w.players[far].k=w.players[outside].k=hidden
 w.players[far].username='HiddenRanger'
 w.tiles[hidden].m=[{id:96,name:'HiddenWolf',h:10}]
 w.tiles[hidden].loot=[{bag:[1]}]
 w.tiles[edge].m=[{id:97,name:'VisibleWolf',h:10}]
 w.fights={[hidden]:{left:[far],right:[outside],mob:false}}
 w.teams=[[far,outside]];w.invites={[id]:far}
 const data=view(r,A),snap=data.world
 assert.equal(Object.keys(snap.tiles).length,81)
 assert(snap.players[near])
 assert.equal(snap.tiles[edge].m[0].name,'VisibleWolf')
 assert(!snap.players[far]&&!snap.tiles[hidden]&&!snap.fights[hidden])
 assert(!snap.invite&&!snap.teams.length)
 assert(!JSON.stringify(data).includes('Hidden'))
 w.players[id].k=G.at(0,0)
 assert.equal(Object.keys(view(r,A).world.tiles).length,25)
 w.players[id].k=G.at(13,12)
 assert.equal(view(r,A).world.tiles[hidden].m[0].name,'HiddenWolf')
})

test('atlas renders from fixed terrain alone and field pads corners with ocean',()=>{
 let log=[]
 const ctx={fillRect(...args){log.push([this.fillStyle,...args])},strokeRect(){},save(){},translate(){},restore(){},fillText(){}}
 const canvas={getContext:()=>ctx},box={Game:G,document:{getElementById:()=>canvas}}
 vm.runInNewContext(readFileSync(new URL('./dist/map.js',import.meta.url),'utf8'),box)
 const p={k:G.at(0,0),id:111},w=G.world()
 box.draw({},p,true)
 assert.equal(canvas.width,1050)
 const first=JSON.stringify(log)
 log=[]
 w.tiles[0].m=[{name:'Wolf'}]
 w.players[1]={id:1,k:0,h:50}
 box.draw(w,p,true)
 assert.equal(JSON.stringify(log),first)
 log=[]
 box.draw(w,p)
 assert.deepEqual([canvas.width,canvas.height],[378,378])
 assert.equal(log.filter(x=>x[0]==='#123b4b').length,56)
})

test('Woods protect new spawns across the boundary and still allow packs',()=>{
 for(let i=0;i<25;i++)for(const k of [G.at(i,0),G.at(i,24),G.at(0,i),G.at(24,i)])assert.equal(G.depth(k),1)
 const r=pair(37),a=player(r,A),b=player(r,B)
 G.encounters(r.world)
 assert(!r.world.fights[37])
 assert(!send(r,A,'fight',b.id))
 assert(!send(r,A,'hit',b.id))
 assert(G.pvp(36)&&G.pvp(38))
})
test('slot validation, swaps and vault access',()=>{
 const r=pair(36),p=player(r,A)
 p.vault=[6,7];p.bag=[0]
 const move=(from,i,to,j,item,other=null)=>act(r,A,{a:'transfer',turn:r.world.turn,from,i,to,j,item,other})
 assert(!move('vault',0,'eq',0,6))
 assert(move('vault',0,'eq',6,6))
 assert(move('vault',0,'eq',11,7))
 assert(move('eq',6,'bag',19,6))
 assert(move('bag',0,'bag',1,0,6))
 assert.deepEqual(p.bag,[6,0])
 assert(!move('bag',0,'vault',100,6))
 assert(move('bag',0,'vault',99,6))
 p.k=37
 assert(!move('vault',0,'bag',0,6,0))
 assert.deepEqual(p.vault,[6])
})

test('ground slots retain identity across contention, different targets, expiry and combat',()=>{
 const r=pair(36),w=r.world,a=player(r,A),b=player(r,B),t=w.tiles[36]
 b.eq[6]=6
 t.loot=[{bag:[7,8,9,10],end:now+300000},{bag:[0],end:now+1000}]
 const [first,second,third,fourth,last]=view(r,A).world.tiles[36].ground
 for(const uid of [A,B])assert(send(r,uid,'loot',second.id))
 tick(r,now)
 assert.deepEqual(b.bag,[8]);assert.deepEqual(a.bag,[])
 assert.deepEqual(t.loot[0].bag,[7,9,10])
 assert(send(r,A,'loot',last.id));assert(send(r,B,'loot',third.id))
 tick(r,now+5000)
 assert.deepEqual(a.bag,[]);assert.deepEqual(b.bag,[8,9])
 assert(send(r,A,'loot',first.id));assert(send(r,B,'loot',fourth.id))
 tick(r,now+10000)
 assert.deepEqual(a.bag,[7]);assert.deepEqual(b.bag,[8,9,10])
 const duel=pair(),k=player(duel,A).k
 duel.world.tiles[k].loot=[{bag:[0],end:now+300000}]
 assert(!send(duel,A,'loot'))
 assert(!view(duel,B).world.tiles[k].ground)
})
test('a fight started this turn locks a spectator out of an already queued pickup',()=>{
 const r=pair(38),w=r.world
 w.fights={}
 const c=join(r,'spectator',{k:38})
 w.tiles[38].loot=[{bag:[1],end:now+300000}]
 assert(send(r,'spectator','loot'))
 assert(send(r,A,'fight',r.users[B]))
 tick(r,now)
 assert.deepEqual(w.players[c].bag,[])
 assert(!send(r,'spectator','loot'))
 assert.deepEqual(w.tiles[38].loot[0].bag,[1])
})

test('retapping right clears just that queued step and stays stopped across turns',()=>{
 const r=pair(36),p=player(r,A)
 assert(send(r,A,'move',37))
 assert(!send(r,A,'cancelMove',45))
 assert.equal(p.q.i,37)
 assert(send(r,A,'cancelMove',37))
 assert.equal(view(r,A).world.players[p.id].q,null)
 tick(r,now);tick(r,now+5000)
 assert.equal(p.k,36)
 assert(send(r,A,'move',37))
 tick(r,now+10000)
 assert.equal(p.k,37)
 assert(send(r,A,'move',38))
 assert(send(r,A,'cancelMove',38))
 tick(r,now+15000);tick(r,now+20000)
 assert.equal(p.k,37)
})

test('leaving green ends protection until a new spawn and E13 never reopens prep',()=>{
 const r=pair(36),a=player(r,A)
 assert(send(r,A,'deploy'))
 for(const k of [37,38,37,36]){
  r.world.tiles[k].next=now+60000
  assert(send(r,A,'move',k))
  tick(r,now)
  assert.equal(a.k,k)
  assert.equal(G.safe(a),r.world.turn===1)
 }
 assert(!view(r,A).world.players[a.id].vault)
 const restored=createRoom()
 join(restored,A,r.pending[A])
 assert(!G.safe(player(restored,A)))
 a.h=0;assert(send(r,A,'reset'));assert(G.safe(player(r,A)))
})
test('initiating against an exposed player removes the tag immediately even on E13',()=>{
 const r=pair(36),w=r.world,a=player(r,A),b=player(r,B)
 assert(!send(r,A,'fight',b.id));assert(G.safe(a))
 b.pvpSafe=false;b.prep=false
 assert(!send(r,B,'fight',a.id))
 assert(send(r,A,'fight',b.id));assert(!G.safe(a))
 assert.equal(r.pending[A].pvpSafe,false)
 assert(send(r,A,'wait'));assert(!G.safe(a))
 assert(send(r,B,'fight',a.id))
 tick(r,now);assert(w.fights[36])
})
test('protected party members cannot be pulled into PvP',()=>{
 const r=pair(37),w=r.world,a=player(r,A),b=player(r,B)
 w.fights={}
 const c=join(r,'third',{k:37,pvpSafe:true})
 w.teams=[[c,b.id]];b.pvpSafe=false
 assert(send(r,A,'fight',b.id))
 tick(r,now)
 assert.deepEqual(w.fights[37].right,[b.id])
 assert.deepEqual(G.team(w,c),[c])
 assert(G.safe(w.players[c]))
})
test('Moonwell raises Mana capacity',()=>{
 const p=G.spawn(G.world(),1)
 assert.equal(G.stats(p).mana,20)
 p.eq[7]=10
 assert.equal(G.stats(p).mana,40)
})

for(const [name,kit] of Object.entries(G.moves))test(name+' adapts to Parry, respects stun and guards one strike',()=>{
 const r=pair(),w=r.world,a=player(r,A),m={id:1,name,d:5,h:100,max:100}
 const f=w.fights[38]={mob:true,left:[a.id],right:[1],due:2}
 w.tiles[38].m=[m]
 function round(action){
  a.q={a:action,i:1}
  G.resolveBattle(w,38,now)
  return f.tactics[1]
 }
 assert.equal(round('parry').last,kit[0])
 assert.equal(m.stun,1)
 assert.equal(round('parry').last,'Stunned')
 assert.equal(a.stun,1)
 const state=round('wait')
 assert.equal(state.last,kit[1]);assert.equal(state.power,3);assert.equal(a.h,50)
 round('wait');assert.equal(a.h,43);assert.equal(state.power,0)
 state.turn=2
 round('wait');assert.equal(state.last,kit[2]);assert(state.shield)
 round('hit');assert.equal(m.h,97);assert(!state.shield)
 round('hit');assert.equal(m.h,92)
})
test('unstunned pack members prepare immediately on a repeated Parry',()=>{
 const r=pair(),w=r.world,a=player(r,A)
 w.fights[38]={mob:true,left:[a.id],right:[1,2],due:2}
 w.tiles[38].m=[1,2].map(id=>({id,name:'Wolf',d:5,h:15,max:15}))
 for(let n=0;n<2;n++){a.q={a:'parry',i:1};G.resolveBattle(w,38,now)}
 assert.equal(w.fights[38].tactics[2].last,'Howl')
 assert.equal(a.h,46)
 assert.equal(a.stun,1)
})

test('three inactive PvP rounds unlock the tile without moving or killing anyone',()=>{
 const r=pair(),w=r.world,a=player(r,A),b=player(r,B)
 w.fights[38].ends=now+10000
 for(let i=1;i<=5;i++)tick(r,now+i*5000)
 assert.equal(w.fights[38].idleRounds,2)
 assert(!send(r,A,'move',37))
 tick(r,now+30000)
 assert(!w.fights[38])
 assert.deepEqual([a.h,b.h,a.k,b.k],[50,50,38,38])
 assert(send(r,A,'move',37))
})
test('a deliberate Wait or attack resets inactivity and spectators do not count',()=>{
 const r=pair(),w=r.world,f=w.fights[38]
 join(r,'watcher',{k:38})
 f.ends=now
 const round=i=>assert(expireRounds(r,now+i*10000))
 round(0);round(1)
 assert(send(r,A,'wait'));round(2)
 assert.equal(f.idleRounds,0)
 round(3);round(4)
 assert(send(r,B,'hit',r.users[A]));round(5)
 assert.equal(f.idleRounds,0)
 round(6);round(7)
 assert(send(r,'watcher','wait'));round(8)
 assert(!w.fights[38])
})
test('monster fights continue through three missed rounds',()=>{
 const r=pair(),w=r.world,a=player(r,A)
 w.tiles[38].m=[{id:1,name:'Slime',h:9,d:3}]
 w.fights[38]={left:[a.id],right:[1],mob:true,ends:now}
 for(let i=0;i<3;i++)expireRounds(r,now+i*10000)
 assert.equal(w.fights[38].round,3)
})

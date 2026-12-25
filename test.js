const G=require('./dist/game'),assert=require('node:assert/strict')
let w=G.world(),p=G.spawn(w,101),b=G.spawn(w,102)
p.k=b.k=37
p.eq[6]=6;p.eq[7]=p.eq[8]=8
p.q={a:'hit',i:102};b.q={a:'hit',i:101}
G.step(w)
assert.equal(p.m,20);assert.equal(b.h,46);assert.equal(p.h,46)
b.h=1;b.bag=[4];p.q={a:'hit',i:102};G.step(w)
assert.equal(b.h,0)
let body=w.tiles[37].loot[0];assert.deepEqual(body.bag,[4])
p.k=20;p.q={a:'bank'};G.step(w,body.end)
assert.equal(w.players[101].vault.length,3);assert.equal(w.tiles[37].loot.length,0)
G.step(w,body.end+1500000);assert.equal(w.tiles[37].m.length,0)
let z=G.world(),r=G.spawn(z,103)
z.tiles[37].m=[{id:1,name:'Slime',h:9,d:3}]
for(let a of ['move','hit','hit','loot']){r.q={a,i:a==='move'?37:1};G.step(z)}
assert.equal(r.bag.length,1)
console.log('Combat, initiative, mana, extraction, expiry and loot passed')

function duel(){
 const w=G.world(),a=G.spawn(w,101),b=G.spawn(w,102)
 a.k=b.k=37
 w.tiles[37].next=Infinity;w.tiles[37].last=Date.now()
 a.m=7
 a.q={a:'parry',i:b.id}
 return {w,a,b}
}
{
 const {w,a,b}=duel()
 b.eq[6]=6;b.eq[7]=b.eq[8]=8
 b.q={a:'hit',i:a.id}
 G.step(w)
 assert.deepEqual([a.h,a.m,b.stun,b.m],[50,9,1,20])
 a.q={a:'hit',i:b.id};b.q={a:'run'}
 G.step(w)
 assert.deepEqual([b.h,a.m,b.stun,b.k],[46,9,0,37])
}
{
 const {w,a,b}=duel()
 b.m=1;b.q={a:'hit',i:a.id}
 G.step(w)
 assert.deepEqual([a.m,a.stun],[2,1])
 b.q={a:'hit',i:a.id};b.m=20
 G.step(w)
 assert.deepEqual([a.h,a.stun,a.m],[46,0,4])
}
{
 const {w,a,b}=duel(),c=G.spawn(w,103)
 c.k=37
 b.q=c.q={a:'hit',i:a.id}
 G.step(w)
 assert.equal(a.h,46)
}
{
 const {w,a,b}=duel()
 b.k=36
 const mob={id:1,h:9,d:3}
 w.tiles[37].m.push(mob)
 a.q.i=1
 G.step(w)
 assert.deepEqual([a.h,a.m,mob.stun],[50,9,1])
 G.step(w);assert.equal(a.h,50);assert.equal(mob.stun,0)
 a.m=0;a.q={a:'parry',i:1}
 G.step(w)
 assert.equal(a.h,48)
}
{
 const {w,a,b}=duel()
 a.credit=4;b.eq[6]=6
 a.q={a:'hit',i:b.id};b.q={a:'hit',i:a.id}
 a.h=b.h=4
 G.step(w)
 assert.deepEqual([a.h,b.h,a.credit],[0,4,undefined])
}
console.log('Parry, stun expiry, crowd combat and initiative passed')

for(const [r,e,pct] of [[5,15,10],[10,15,10],[20,25,30],[5,5,50],[15,10,60],[10,5,70],[15,5,90],[20,5,90]])
 assert.equal(G.escapeChance(r,e),pct)
for(const roll of [0.499,0.5]){
 const {w,a}=duel()
 a.m=10;a.prev=36;a.q={a:'run'}
 G.step(w,Date.now(),()=>roll)
 assert.deepEqual([a.k,a.m,a.stun],[roll<0.5?36:37,2,0])
}
{
 const {w,a,b}=duel()
 a.m=20;a.q={a:'move',i:36}
 G.step(w);assert.equal(a.k,37)
 w.tiles[37].m.push({id:1,h:9,d:3})
 assert.equal(G.runOdds(w,a),50)
 b.eq[6]=6
 assert.equal(G.runOdds(w,a),10)
 a.q={a:'run'}
 G.step(w,Date.now(),()=>0.11)
 assert.deepEqual([a.k,a.m,a.h],[37,12,50])
 b.k=36
 assert.equal(G.runOdds(w,a),50)
 a.q={a:"run"}
 G.step(w,Date.now(),()=>0.6)
 assert.deepEqual([a.k,a.m,a.h],[37,4,48])
}
console.log('Run caps, scaling, costs, movement and group checks passed')

{
 const w=G.world(),p=G.spawn(w,1),other=G.spawn(w,2)
 assert.equal(new Set(G.coords.map(([x,y])=>G.at(x,y))).size,625)
 assert(!G.near(G.at(24,0),G.at(0,1)))
 assert.equal(G.offset(36,1,0),37)
 w.tiles[37].m=[{id:++w.id,h:9,d:3}];w.tiles[37].last=Date.now()
 p.q={a:'move',i:37}
 G.pulse(w)
 const m=w.tiles[37].m[0]
 p.q={a:'hit',i:m.id}
 other.q={a:'move',i:G.offset(36,0,1)}
 G.pulse(w)
 assert.equal(other.k,45)
 assert.equal(p.h,50)
 assert.equal(m.h,9)
 G.pulse(w)
 assert.equal(m.h,4)
 assert.equal(p.h,48)
}

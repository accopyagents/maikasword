const G=require('./dist/game'),assert=require('node:assert/strict')
let w=G.world(),p=G.spawn(w,101),b=G.spawn(w,102)
p.k=b.k=37
p.eq[6]=6;p.eq[7]=p.eq[8]=8
p.q={a:'hit',i:102};b.q={a:'hit',i:101}
G.step(w)
assert.equal(p.m,14);assert.equal(b.h,34);assert.equal(p.h,46)
b.h=1;b.bag=[4];p.q={a:'hit',i:102};G.step(w)
assert.equal(b.h,0)
let body=w.tiles[37].loot[0];assert.deepEqual(body.bag,[4])
p.k=20;p.q={a:'bank'};G.step(w,body.end)
assert.equal(w.players[101].vault.length,3);assert.equal(w.tiles[37].loot.length,0)
G.step(w,body.end+1500000);assert.equal(w.tiles[37].m.length,0)
let z=G.world(),r=G.spawn(z,103)
for(let a of ['move','hit','hit','loot']){r.q={a,i:a==='move'?37:1};G.step(z)}
assert.equal(r.bag.length,1)
console.log('Combat, initiative, mana, extraction, expiry and loot passed')

const Game=(()=>{
const gates=[20,40,60], slots=['Hand','Offhand','Helmet','Chest','Pants','Gloves','Boots','Charm','Charm','Charm','Charm','Charm']
const items=[
 ['Sunblade',0,'+4 power'],['Buckler',1,'+1 armor'],['Oak helm',2,'+8 HP'],['Mail',3,'+2 armor'],['Breeches',4,'+10 HP'],['Gauntlets',5,'+2 power'],['Swift boots',6,'+5 dex'],
 ['Blood pearl',7,'Heal 3 per hit'],['Twin fang',7,'+5 dex'],['Ember',7,'Double power'],['Moonwell',7,'+20 wisdom'],['Storm eye',7,'Hit all monsters']]
const depth=k=>4-Math.max(Math.abs(k%9-4),Math.abs(Math.floor(k/9)-4))
const near=(a,b)=>Number.isInteger(b)&&b>=0&&b<81&&Math.abs(a%9-b%9)+Math.abs(Math.floor(a/9)-Math.floor(b/9))===1
function world(){return {turn:0,players:{},tiles:Array.from({length:81},()=>({m:[],loot:[],last:0,next:0})),id:0}}
function spawn(w,id,vault=[]){
 return w.players[id]={id,k:36,h:50,m:20,eq:Array(12).fill(null),bag:[],vault,stun:0,q:null,log:['Travel east to face your first slime.']}
}
function stats(p){
 let s={pow:5,dex:5,hp:50,arm:1,wis:20,heal:0,storm:false}
 for(let i of p.eq)if(i!==null){
 let key=['pow','arm','hp','arm','hp','pow','dex','heal','dex',null,'wis'][i]
 if(key)s[key]+=[4,1,8,2,10,2,5,3,5,0,20][i]
 if(i===11)s.storm=true
 }
 s.pow*=2**p.eq.filter(i=>i===9).length
 return s
}
function log(p,t){p.log=[t,...p.log].slice(0,5)}
function gear(p,a,i){
 if(!Number.isInteger(i)||i<0||p.h<=0)return
 if(a==='take'&&p.k===36&&p.bag.length<20&&i<p.vault.length)p.bag.push(...p.vault.splice(i,1))
 if(a==='store'&&p.k===36&&i<p.bag.length&&p.vault.length<100)p.vault.push(...p.bag.splice(i,1))
 if(a==='equip'&&i<p.bag.length){
 let n=p.bag[i],j=items[n][1]
 if(j===7){j=p.eq.indexOf(null,7);if(j<0)j=7}
 let old=p.eq[j];p.eq[j]=n;p.bag.splice(i,1);if(old!==null)p.bag.push(old)
 }
 if(a==='off'&&i<12&&p.eq[i]!=null&&p.bag.length<20){p.bag.push(p.eq[i]);p.eq[i]=null}
 let s=stats(p);p.h=Math.min(s.hp,p.h);p.m=Math.min(s.wis,p.m)
}
// Percentage points per extra multiple of the slower actor's Dex.
function escapeChance(runner,enemy){
 return runner>=enemy
  ? Math.min(90,50+20*(runner/enemy-1))
  : Math.max(10,50-80*(enemy/runner-1))
}
function runOdds(w,p){
 let fastest=w.tiles[p.k].m.some(x=>x.h>0)?5:0
 if(depth(p.k))for(const o of Object.values(w.players)){
  if(o.id!==p.id&&o.h>0&&o.k===p.k)fastest=Math.max(fastest,o.eq?stats(o).dex:o.dex)
 }
 return fastest?escapeChance(stats(p).dex,fastest):null
}
function step(w,now=Date.now(),roll=Math.random){
 w.turn++
 let ps=Object.values(w.players).filter(p=>p.h>0).sort((a,b)=>stats(b).dex-stats(a).dex)
 function drop(k,bag,body=false){w.tiles[k].loot.push({bag,body,end:now+300000})}
 function hit(t,d){
 t.h=Math.max(0,t.h-Math.max(1,d-stats(t).arm))
 if(!t.h){drop(t.k,t.bag.concat(t.eq.filter(i=>i!=null)),true);t.bag=[];t.eq.fill(null);log(t,'Fallen. Your body lasts five minutes.')}
 }
 for(let t of w.tiles){t.loot=t.loot.filter(l=>l.end>now);if(now-t.last>=1500000)t.m=[]}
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
  const q=p.q||{}, t=w.tiles[p.k]
  p.q=null
  if(!p.stun&&q.a==='parry'){
   const foe=t.m.find(x=>x.id===q.i)||ps.find(x=>x!==p&&x.k===p.k&&depth(p.k)&&x.id===q.i)
   if(foe&&p.m>0)guards.add(p)
   else log(p,'Parry needs mana and a nearby enemy.')
  }
  schedule(p,p.k,q)
 }
 w.tiles.forEach((t,k)=>{if(ps.some(p=>p.k===k))for(let x of t.m)schedule(x,k,null)})
 events.sort((a,b)=>b.dex-a.dex)

 for(const {x:p,k,q} of events){
  if(!p.h)continue
  if(!q){
   const victim=ps.find(o=>o.k===k&&o.h&&w.players[o.id]===o)
   if(victim&&!block(victim,p))hit(victim,p.d)
   continue
  }
  const s=stats(p),t=w.tiles[k],a=q.a,i=q.i

 if(a==='move'&&near(k,i)){
 if(runOdds(w,p)!==null)log(p,'Use Run to leave combat.')
 else p.k=i
 }
 if(a==='run'){
 const chance=runOdds(w,p)
 if(chance===null)log(p,'No enemies left. Move normally.')
 else if(p.m<10)log(p,'Need 10 mana.')
 else {
  p.m-=10
  if(roll()<chance/100){p.k=p.prev??36;log(p,'Escaped.')}
  else log(p,'Escape failed. Lost this move.')
 }
 }
 if(a==='loot'){
 for(let l of t.loot)p.bag.push(...l.bag.splice(0,20-p.bag.length))
 t.loot=t.loot.filter(l=>l.body||l.bag.length)
 log(p,'Collected available loot.')
 }
 if(a==='bank'&&gates.includes(k)&&!t.m.length){
 let all=p.bag.concat(p.eq.filter(x=>x!=null))
 if(all.length+p.vault.length<=100){let fresh=spawn(w,p.id,p.vault.concat(all));log(fresh,'Extracted '+all.length+' items.');continue}
 log(p,'Vault too full.')
 }
 if(a==='hit'||a==='skill'){
 let mob=t.m.find(x=>x.id===i),target=ps.find(x=>w.players[x.id]===x&&x.id===i&&x!==p&&x.k===k&&depth(k)>0)
 let cost=a==='hit'?2:5
 if(a==='skill'&&p.eq[0]!==0)continue
 if(!(mob||target)?.h){log(p,'Target unavailable.');continue}
 if(p.m<cost){log(p,'Out of mana.');continue}
 if(target&&block(target,p))continue
 p.m-=cost;let d=s.pow*(cost===5?2:1)
 p.h=Math.min(s.hp,p.h+s.heal)
 if(target)hit(target,d)
 else for(let x of s.storm?[...t.m]:[mob]){
 x.h=Math.max(0,x.h-d)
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
 if(!p.h||w.players[p.id]!==p)continue
 const s=stats(p)
 p.m=Math.min(s.wis,p.m+s.wis/10)
 }
 let total=w.tiles.reduce((n,t)=>n+t.m.length,0)
 for(let k=0;k<81;k++){
 let t=w.tiles[k],here=ps.filter(p=>p.k===k&&p.h&&w.players[p.id]===p)
 if(!here.length||!depth(k))continue
 let d=depth(k)

 if(now>=t.next&&total<48&&t.m.length<Math.min(3,d)&&(!t.m.length||Math.random()<.14)){
 let h=[0,9,15,22,32][d]
 t.m.push({id:++w.id,h,max:h,name:['','Slime','Wolf','Wraith','Ogre'][d],d:d*2+1});total++;t.next=now+20000
 }
 t.last=now
 }
}
return {escapeChance,runOdds,world,spawn,step,gear,stats,items,slots,depth,near,gates}
})()
if(typeof module!=='undefined')module.exports=Game

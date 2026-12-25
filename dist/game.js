const Game=(()=>{
const gates=[20,40,60], slots=['Hand','Offhand','Helmet','Chest','Pants','Gloves','Boots','Charm','Charm','Charm','Charm','Charm']
const items=[
 ['Sunblade',0,'+4 power'],['Buckler',1,'+1 armor'],['Oak helm',2,'+8 HP'],['Mail',3,'+2 armor'],['Breeches',4,'+10 HP'],['Gauntlets',5,'+2 power'],['Swift boots',6,'+5 dex'],
 ['Blood pearl',7,'Heal 3 per hit'],['Twin fang',7,'+5 dex'],['Ember',7,'Double power'],['Moonwell',7,'+20 wisdom'],['Storm eye',7,'Hit all monsters']]
const depth=k=>4-Math.max(Math.abs(k%9-4),Math.abs(Math.floor(k/9)-4))
const near=(a,b)=>Number.isInteger(b)&&b>=0&&b<81&&Math.abs(a%9-b%9)+Math.abs(Math.floor(a/9)-Math.floor(b/9))===1
function world(){return {turn:0,players:{},tiles:Array.from({length:81},()=>({m:[],loot:[],last:0,next:0})),id:0}}
function spawn(w,id,vault=[]){
 return w.players[id]={id,k:36,h:50,m:20,eq:Array(12).fill(null),bag:[],vault,credit:0,q:null,log:['Travel east to face your first slime.']}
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
function step(w,now=Date.now()){
 w.turn++
 let ps=Object.values(w.players).filter(p=>p.h>0).sort((a,b)=>stats(b).dex-stats(a).dex)
 function drop(k,bag,body=false){w.tiles[k].loot.push({bag,body,end:now+300000})}
 function hit(t,d){
 t.h=Math.max(0,t.h-Math.max(1,d-stats(t).arm))
 if(!t.h){drop(t.k,t.bag.concat(t.eq.filter(i=>i!=null)),true);t.bag=[];t.eq.fill(null);log(t,'Fallen. Your body lasts five minutes.')}
 }
 for(let t of w.tiles){t.loot=t.loot.filter(l=>l.end>now);if(now-t.last>=1500000)t.m=[]}
 for(let p of ps){
 if(!p.h)continue
 let s=stats(p),k=p.k,t=w.tiles[k],q=p.q||{},a=q.a,i=q.i
 p.q=null;p.credit+=s.dex
 let count=Math.floor(p.credit/5);p.credit%=5
 if(a==='move'&&near(k,i)){
 if(t.m.length)log(p,'Use Run to leave combat.')
 else p.k=i
 }
 if(a==='run'){
 if(p.m>=10){p.m-=10;p.k=p.prev??36;log(p,'Escaped.')}else log(p,'Need 10 mana.')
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
 let mob=t.m.find(x=>x.id===i),target=ps.find(x=>x.id===i&&x!==p&&x.k===k&&depth(k)>0)
 let cost=a==='hit'?2:5
 if(a==='skill'&&p.eq[0]!==0)continue
 for(let j=0;j<count;j++){
 if(!(mob||target)?.h){if(!j)log(p,'Target unavailable.');break}
 if(p.m<cost){log(p,'Out of mana.');break}
 p.m-=cost;let d=s.pow*(cost===5?2:1)
 p.h=Math.min(s.hp,p.h+s.heal)
 if(target)hit(target,d)
 else for(let x of s.storm?[...t.m]:[mob]){
 x.h=Math.max(0,x.h-d)
 if(!x.h){let n=Math.floor(Math.random()*items.length);drop(k,[n]);log(p,x.name+' dropped '+items[n][0]);t.m.splice(t.m.indexOf(x),1);t.next=now+60000}
 }
 }
 }
 if(p.k!==k)p.prev=k
 p.m=Math.min(s.wis,p.m+s.wis/10)
 }
 let total=w.tiles.reduce((n,t)=>n+t.m.length,0)
 for(let k=0;k<81;k++){
 let t=w.tiles[k],here=ps.filter(p=>p.k===k&&p.h&&w.players[p.id]===p)
 if(!here.length||!depth(k))continue
 let d=depth(k)
 for(let x of t.m){let p=here.find(p=>p.h);if(p)hit(p,x.d)}
 if(now>=t.next&&total<48&&t.m.length<Math.min(3,d)&&(!t.m.length||Math.random()<.14)){
 let h=[0,9,15,22,32][d]
 t.m.push({id:++w.id,h,max:h,name:['','Slime','Wolf','Wraith','Ogre'][d],d:d*2+1});total++;t.next=now+20000
 }
 t.last=now
 }
}
return {world,spawn,step,gear,stats,items,slots,depth,near,gates}
})()
if(typeof module!=='undefined')module.exports=Game

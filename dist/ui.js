const $=id=>document.getElementById(id),G=Game
let world,p,tab='Bag',target,deadline=Date.now()+5000,online=location.search==='?shared',key=sessionStorage.maikaKey||(sessionStorage.maikaKey=crypto.randomUUID()),busy=false
const btn=(a,i,label,cls='')=>'<button class="'+cls+'" data-a="'+a+'" data-i="'+i+'">'+label+'</button>'
function paint(){
 let s=G.stats(p),t=world.tiles[p.k],d=G.depth(p.k)
 draw(world,p)
 $('mode').textContent=online?'Shared · Ranger '+p.id:'Solo playtest'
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
 $('log').innerHTML=p.log.join('<br>')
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
 if(online)return sync(a,i)
 if(a==='reset'&&!p.h)p=G.spawn(world,p.id,p.vault)
 else if(['take','store','equip','off'].includes(a))G.gear(p,a,i)
 else p.q={a,i}
 solo()
}
document.onclick=e=>{let {a,i}=e.target.dataset;if(a)send(a,Number(i))}
$('map').onclick=e=>{let b=e.target.getBoundingClientRect(),k=Math.floor((e.clientX-b.left)*9/b.width)+9*Math.floor((e.clientY-b.top)*9/b.height);if(p&&G.near(p.k,k))send('move',k)}
document.onkeydown=e=>{let n={ArrowLeft:-1,ArrowRight:1,ArrowDown:9,ArrowUp:-9}[e.key];if(p&&n){e.preventDefault();if(G.near(p.k,p.k+n))send('move',p.k+n)}}
if(online){sync();setInterval(()=>sync(),750)}
else{
 world=JSON.parse(localStorage.maikaSave||'null')||G.world();p=world.players[101]||G.spawn(world,101);solo()
 setInterval(()=>{G.step(world);p=world.players[101];deadline=Date.now()+5000;solo()},5000)
}
setInterval(()=>{if(world)$('clock').textContent='Turn '+(world.turn+1)+' · '+Math.max(0,(deadline-Date.now())/1000).toFixed(1)+'s'},100)


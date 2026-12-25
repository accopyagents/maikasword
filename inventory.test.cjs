const vm=require('node:vm'),fs=require('fs'),assert=require('node:assert/strict')
const elements={},noop=()=>{},context=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]||noop})
function element(){return {dataset:{},children:[],style:{setProperty:noop},focus:noop,closest(){return this},getContext:()=>context,classList:{toggle:noop,add:noop,remove:noop},append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute:noop}}
const doc={getElementById:id=>elements[id]??=element(),createElement:element,querySelectorAll:()=>[],querySelector:element,hidden:true}
const box={setTimeout:fn=>fn,document:doc,assert,location:{hash:'',search:''},URLSearchParams,WebSocket:{OPEN:1},sessionStorage:{getItem:()=>null},window:{addEventListener:noop},setInterval:noop,clearTimeout:noop,console}
for(const name of ['game','map','ui'])vm.runInNewContext(fs.readFileSync('dist/'+name+'.js','utf8'),box)
vm.runInNewContext(`
world=G.world();p=G.spawn(world,-1,[6,7]);p.username='Player'
p.bag=[0,1,2];world.fights={}
ready=true;socket={readyState:1,send(msg){if(JSON.parse(msg).a==='deploy')p.prep=false;else assert(G.transfer(p,JSON.parse(msg)));paint()}}
paint()
const cell=(k,i)=>panel.children[k].children[1].children[i]
assert.equal(panel.children.length,3)
panel.onclick({target:cell(1,0)});panel.onclick({target:cell(0,0)})
assert.equal(p.eq[0],0)
panel.ondragstart({target:cell(2,0),dataTransfer:{setData(){}}})
panel.ondrop({target:cell(0,6),preventDefault(){}})
assert.equal(p.eq[6],6)
$('deploy').onclick();$('pack').onclick()
assert.equal(panel.children.length,2)
p.k=37;delete p.vault;paint()
assert.equal(panel.children.length,2)
$('pack').onclick()
const sent=[]
socket.send=msg=>sent.push(JSON.parse(msg))
const right={key:'ArrowRight',preventDefault(){}}
document.onkeydown(right);document.onkeyup(right);assert(!held&&!walking)
document.onkeydown(right);document.onkeyup(right)
assert(!p.q&&!held&&!walking)
assert.equal(sent[1].a,'cancelMove');assert.equal(sent[1].i,38)
sent.length=0
document.onkeydown(right);held.timer();document.onkeyup(right)
assert.equal(p.walkTo,38)
world.turn++;p.k=38;p.q=null
advanceWalk();advanceWalk()
assert.equal(sent.length,2);assert.equal(sent[1].i,39)
document.onkeydown(right);document.onkeyup(right)
assert(!walking&&!held);assert.equal(sent.length,3);assert.equal(sent[2].a,'cancelMove')
world.turn++;advanceWalk();assert.equal(sent.length,3)
const map=$('map')
map.width=map.height=378
map.getBoundingClientRect=()=>({width:378,height:378,left:0,top:0})
map.setPointerCapture=()=>{}
const pointer={target:map,button:0,isPrimary:true,pointerId:12,clientX:231,clientY:189,preventDefault(){}}
map.onpointerdown(pointer);held.timer();map.onpointerup(pointer)
assert.equal(p.walkTo,39)
map.onpointerdown(pointer);map.onpointerup(pointer)
assert(!walking&&!held);assert.equal(sent.at(-1).a,'cancelMove')
map.onpointerdown(pointer);map.onpointerup(pointer)
assert.equal(p.q.i,39)
map.onpointerdown(pointer);map.onpointerup(pointer)
assert(!held&&!p.q);assert.equal(sent.at(-1).a,'cancelMove')
for(const n of [5,4,3,2,1]){
 deadline=Date.now()+n*1000-50
 updateClock()
 assert.equal($('clock').children[0].dataset.frame,String(n))
}
direction(37,'a');held.timer();assert(walking)
world.fights[38]={left:[p.id],right:[1],mob:true}
advanceWalk();assert(!walking)
p.h=0;p.death={foe:'Wolf',items:[0,0,1],expires:Date.now()+300000}
paint()
assert.equal(board.className,'fallen');assert(!$('death').hidden)
assert.equal($('defeat').textContent,'Defeated by Wolf.')
assert.equal($('lost').children.length,3)
document.onkeydown(right);assert(!held)
$('restart').onclick();assert.equal(sent.at(-1).a,'reset')
p=G.spawn(world,p.id);world.fights={};paint()
assert($('death').hidden);assert.equal(board.className,'prep')
console.log('Death screen, duplicate drops and restart passed')
console.log('Walking, cancellation and combat stop passed')
console.log('Prep, click equip, drag equip, deploy, bag and field checks passed')
`,box)
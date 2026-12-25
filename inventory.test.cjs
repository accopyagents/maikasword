const vm=require('node:vm'),fs=require('fs'),assert=require('node:assert/strict')
const elements={},noop=()=>{},context=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]||noop})
function element(){return {children:[],style:{setProperty:noop},focus:noop,closest(){return this},getContext:()=>context,classList:{toggle:noop,add:noop,remove:noop},append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute:noop}}
const doc={getElementById:id=>elements[id]??=element(),createElement:element,querySelector:element,hidden:true}
const box={document:doc,assert,location:{hash:'',search:''},URLSearchParams,WebSocket:{OPEN:1},sessionStorage:{getItem:()=>null},window:{addEventListener:noop},setInterval:noop,clearTimeout:noop,console}
for(const name of ['game','map','ui'])vm.runInNewContext(fs.readFileSync('dist/'+name+'.js','utf8'),box)
vm.runInNewContext(`
world=G.world();p=G.spawn(world,-1,[6,7]);p.username='Player'
p.bag=[0,1,2];world.fights={}
ready=true;socket={readyState:1,send(msg){assert(G.transfer(p,JSON.parse(msg)));paint()}}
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
console.log('Prep, click equip, drag equip, deploy, bag and field checks passed')
`,box)
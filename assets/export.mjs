// Export the existing canvas art as SVG without a browser or dependencies.
// Run from the repository root with node assets/export.mjs.
import {readFileSync,writeFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const read=p=>readFileSync(p,'utf8')
const write=(p,data)=>writeFileSync('assets/'+p,data)
const map=read('dist/map.js'),ui=read('dist/ui.js')
const markup=read('dist/index.html')
let layer=0,lastColor='',paths={},tx=0,ty=0,stack=[],defs=''
const c={
 save(){stack.push([tx,ty])},restore(){[tx,ty]=stack.pop()},
 translate(x,y){tx+=x;ty+=y},
 createLinearGradient(){return {addColorStop(at,col){defs+='<stop offset="'+at+'" stop-color="'+col+'"/>'}}},
 fillRect(x,y,w,h){
  if(!w||!h)return
  const color=typeof this.fillStyle==='string'?this.fillStyle:'url(#sky)'
  if(lastColor!==color){lastColor=color;layer++}
  const key=layer+'|'+color
  paths[key]=(paths[key]||'')+'M'+(x+tx)+' '+(y+ty)+'h'+w+'v'+h+'h-'+w+'Z'
 }
}
function sheet(file,width,height,draw){
 paths={};defs='';draw()
 const gradient=defs?'<defs><linearGradient id="sky" x2="0" y2="150" gradientUnits="userSpaceOnUse">'+defs+'</linearGradient></defs>':''
 const body=Object.entries(paths).map(([color,d])=>'<path fill="'+color.split('|')[1]+'" d="'+d+'"/>').join('\n')
 assert(body&&!/undefined|NaN/.test(body))
 write(file,'<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" shape-rendering="crispEdges">'+gradient+'\n'+body+'\n</svg>\n')
}
const helpers=map.slice(map.indexOf('function box'),map.indexOf(' if(portrait){'))
const tiles=map.split('\n').filter(line=>/if\(Game.gates.includes\(k\)\)|if\(t.loot.some/.test(line)).join('\n')
const art=vm.runInNewContext(helpers+'\n'+map.slice(map.indexOf('function scenery'))+'\nfunction tile(x,y,k){const Game={gates:[20]},t={loot:k===1?[{bag:[1]}]:[]};'+tiles+'}\n;({tree,hero,monster,spiral,scenery,tile,drawItem,drawClock,drawMemorial})',{c})
sheet('rangers.svg',378,42,()=>{
 for(let i=0;i<9;i++){
  const eq=Array(12).fill(null)
  if(i>6)eq[i-3]=i-3
  else if(i===6)for(let j=0;j<=6;j++)eq[j]=j
  else if(i>0&&i<6){const slot=[0,0,1,2,3,6][i];eq[slot]=slot}
  art.hero(42*i+7,5,{eq,stun:false})
 }
})
sheet('monsters.svg',168,42,()=>['Slime','Wolf','Wraith','Ogre'].forEach((name,i)=>art.monster(42*i+8,13,{name})))
sheet('world.svg',168,42,()=>{
 art.tree(11,11);art.tile(40,1,20);art.tile(70,-13,1);art.spiral(146,20)
})
sheet('memorial.svg',240,72,()=>art.drawMemorial(c))
sheet('countdown.svg',280,32,()=>{for(let i=0;i<5;i++)art.drawClock(c,5-i,i*56)})
sheet('items.svg',180,12,()=>{for(let n=0;n<15;n++)art.drawItem(c,n,n*12)})
sheet('landscape.svg',384,224,()=>art.scenery(c))
const rows=ui.match(/const font=\[(.*?)\]/)[1].replaceAll("'","").split(',')
sheet('type.svg',rows.length*8,14,()=>{
 c.fillStyle='#fff0cd'
 rows.forEach((row,i)=>[...row].forEach((bits,y)=>{
  for(let x=0;x<3;x++)if(Number(bits)&(4>>x))c.fillRect(i*8+x*2,y*2,2,2)
 }))
})
write('google.svg',markup.match(/<svg[\s\S]*?<\/svg>/)[0].replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))

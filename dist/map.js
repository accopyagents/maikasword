function draw(w,p,wide=false,battle=null){
 const canvas=document.getElementById(battle?'arena':'map')
 const n=wide?Game.size:9
 canvas.width=battle?384:n*42
 canvas.height=battle?224:n*42
 const c=canvas.getContext('2d')
let seed=2371,r=n=>{seed=seed*16807%2147483647;return seed%n}
function box(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
function sprite(x,y,rows,pal,z=2){
 rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!='.')box(x+i*z,y+j*z,z,z,pal[v])}))
}
function tree(x,y){
 sprite(x,y,['....aa....','..aabba...','.abbccba..','.abcccbaa.','abcbbcbbba','abbabbabba','.aaabbbda.','..ddadda..','....ef....','....ef....'],{a:'#255341',b:'#43853b',c:'#92bf3e',d:'#243e38',e:'#613f32',f:'#995834'})
}

 function hero(x,y,o,flip=false){
  c.save();c.translate(x+(flip?27:0),y);if(flip)c.scale(-1,1)
  const eq=o.eq||[]
  sprite(0,0,['..aaa.a..','.abbabba.','abbbbcbba','ababaaaa.','.adedea..','.adddda..','..afffa..','.afgfffa.','.dahhhada','..ai.ia..','..aa.aa..'],{a:'#281e26',b:eq[2]!=null?'#91c3d7':'#884124',c:'#ffc572',d:'#ffc797',e:'#282134',f:eq[3]!=null?'#5396b9':'#fff0cd',g:'#e5953a',h:'#87442a',i:eq[6]!=null?'#7ab5ce':'#503131'},3)
  if(eq[0]===0){box(25,10,3,13,'#efffff');box(22,22,9,3,'#f7b63d')}
  if(eq[1]===1)box(0,20,7,9,'#cc923e')
  if(o.stun)spiral(13,-6)
  c.restore()
 }
 function spiral(x,y){
  for(let a=0;a<11;a+=.1)box(x+Math.round(a*Math.cos(a)),y+Math.round(a*.55*Math.sin(a)),2,2,'#ffda55')
 }
 function monster(x,y,o){
  const color={Slime:'#ff6545',Wolf:'#9da7db',Wraith:'#bf86ee',Ogre:'#96ba49'}[o.name]
  if(o.name!=='Slime'){box(x+3,y-5,4,10,color);box(x+20,y-5,4,10,color)}
  sprite(x,y,['...aaa...','..abbba..','.abbbcba.','abbbbbcba','abdadabca','abbbbbbaa','.aaaaaaa.'],{a:'#402338',b:color||'#e95647',c:'#ffd287',d:'#fff8c5'},3)
  if(o.stun)spiral(x+13,y-10)
 }
 if(battle){
  scenery(c)
  const right=!battle.mob&&battle.right.includes(p.id)
  const sides=right?[battle.right,battle.left]:[battle.left,battle.right]
  sides.forEach((ids,j)=>ids.forEach((id,i)=>{
   const mob=j&&battle.mob,o=mob?w.tiles[p.k].m.find(m=>m.id===id):w.players[id]
   const x=(j?251:105)+(j?1:-1)*Math.floor(i/2)*63,y=ids.length===1?135:95+i%2*65
   box(x-5,y+29,38,5,'#18352c88')
   if(mob)monster(x,y+11,o);else hero(x,y,o,!!j)
   box(x-5,y+39,38,5,'#281e26');box(x-4,y+40,36*o.h/(o.max||(o.eq?Game.stats(o).hp:50)),3,'#ff4357')
   c.fillStyle='#fff0cd';c.font='bold 9px monospace';c.textAlign='center'
   c.fillText(!mob&&id===p.id?'YOU':mob?o.name+' '+(i+1):(o.username||'R'+Math.abs(id)).slice(0,10),x+14,y-12,56)
   if(j&&id===target&&Game.fighter(battle,p.id)){box(x+10,y-24,8,2,'#ffda80');box(x+12,y-22,4,2,'#ffda80')}
  }))
  return
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=wide?Game.at(i,j):Game.offset(p.k,i-4,j-4),x=i*42,y=j*42
  if(k==null){box(x,y,42,42,'#123b4b');box(x+r(31),y+r(39),9,1,'#337184');continue}
  const [u,v]=Game.coords[k],t=w.tiles[k],d=Game.depth(k)
  seed=2371+k*73
  box(x,y,42,42,['#adc95d','#8fb953','#699f59','#627d62','#935c50'][d])
  for(let b=0;b<30;b++)box(x+r(40),y+r(40),2,1,b%3?'#25452f42':'#fffca48c')
  if(u===7||u===17){
   for(let h=0;h<42;h++){
    const z=x+Math.round(6*Math.sin((v*42+h)/28))+10
    box(z,y+h,20,1,'#c0995b');box(z+2,y+h,16,1,'#278ea5');box(z+4,y+h,12,1,'#46c7c5')
    if(h%6===0)box(z+5+r(7),y+h,4,1,'#afe8d9')
   }
   if(v%4===0)for(let b=0;b<8;b++){box(x+b*5,y+14,5,14,'#643728');box(x+b*5,y+15,4,11,'#dcaa65')}
  }else if(r(4)&&k!==36&&!Game.gates.includes(k)){
   tree(x+r(10),y+r(12));if(r(2))tree(x+19,y+17)
  }
 if(k===36)sprite(x+2,y+2,['....a....','...aba...','..abbba..','.abbbbba.','accccccca','.deeeded.','.deddded.','.deddded.'],{a:'#74383a',b:'#de6535',c:'#81392a',d:'#614637',e:'#fff4ba'},3)
 if(Game.gates.includes(k))sprite(x+12,y+9,['...a...','..aba..','.abcba.','abcccba','.abcba.','..aba..','...a...'],{a:'#623b34',b:'#ffc444',c:'#ffffac'},3)

  if(t.m.length)monster(x+9,y+9,t.m[0])
  if(t.loot.length){box(x+29,y+29,11,10,'#533326');box(x+30,y+30,9,4,'#ffda55')}
  if(Object.values(w.players).some(o=>o.id!==p.id&&o.h&&o.k===k))box(x+2,y+30,9,9,'#8b35ce')
  box(x,y,42,1,'#22312145');box(x,y,1,42,'#22312145')
  if(k===p.k||!wide&&Game.near(p.k,k)){
   c.strokeStyle=k===p.k?'#fffbe1':p.q?.i===k?'#ffbd23':'#fffde590';c.lineWidth=k===p.k||p.q?.i===k?3:1;c.strokeRect(x+2,y+2,38,38)
  }
  if(k===p.k){hero(x+7,y+5,p);if(wide){c.lineWidth=5;c.strokeStyle='#ffde61';c.strokeRect(x-4,y-4,50,50)}}
 }
}
function scenery(c){
 let b=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const g=c.createLinearGradient(0,0,0,150)
 g.addColorStop(0,'#20667d');g.addColorStop(.65,'#f6bd79');g.addColorStop(1,'#fbe5a1')
 b(0,0,384,224,g)
 for(let y=-20;y<=20;y++){let r=Math.round(Math.sqrt(400-y*y));b(194-r,65+y,r*2,1,'#fff0b7')}
 for(let i=0;i<3;i++)for(let x=0;x<384;x+=2){
  const y=Math.round(94+i*20+Math.sin(x/29+i)*13+Math.sin(x/13)*5+Math.abs(Math.sin(x/5))*6)
  b(x,y,2,150,['#718985','#386963','#204d45'][i])
 }
 for(let i=0;i<38;i++){
  const x=i*11,h=Math.floor(14+Math.abs(x-192)*.39+Math.sin(i*9)*11)
  for(let j=0;j<h;j+=2){const r=Math.floor(j*.17+j%15*.4);b(x-r,151-h+j,r*2,3,i%2?'#163f39':'#103531')}
 }
 b(0,150,384,74,'#497247')
 for(let i=0;i<370;i++)b(i*173%384,150+i*47%74,2+i%7,1,i%2?'#7da755':'#375e40')
 for(let x=0;x<384;x+=3)b(x,208+Math.round(7*Math.sin(x/21)),3,26,'#143934')
}

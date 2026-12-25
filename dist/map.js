const regions=[
 ['Greenreach','#bada77','#4f9c56','#306642','#d4ef84'],
 ['Foxglove Woods','#6cb870','#22865c','#185245','#abe65d'],
 ['Mossbank','#d9a055','#d66432','#823b38','#ffda64'],
 ['The Hollow','#8866ae','#6646a2','#412866','#e79ff9'],
 ['World Core','#713348','#bd303f','#411932','#ff9c3a']
]
function draw(w,p,wide=false,battle=null,portrait=false){
 const canvas=document.getElementById(portrait?'portrait':battle?'arena':'map')
 const n=wide?Game.size:9
 const frame=canvas.getBoundingClientRect()
 const span=Math.max(1,Math.min(frame.width,frame.height))
 const width=wide||battle||portrait?n:Math.ceil(9*frame.width/span)
 const height=wide||battle||portrait?n:Math.ceil(9*frame.height/span)
 canvas.width=portrait?144:battle?384:width*42
 canvas.height=portrait?96:battle?224:height*42
 const c=canvas.getContext('2d')
let seed=2371,r=n=>{seed=seed*16807%2147483647;return seed%n}
function box(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
function sprite(x,y,rows,pal,z=2){
 rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!='.')box(x+i*z,y+j*z,z,z,pal[v])}))
}
function tree(x,y,d){
 const [, ,leaf,shade,light]=d==null?['','','#43853b','#255341','#92bf3e']:regions[d]
 sprite(x,y,['....aa....','..aabba...','.abbccba..','.abcccbaa.','abcbbcbbba','abbabbabba','.aaabbbda.','..ddadda..','....ef....','....ef....'],{a:shade,b:leaf,c:light,d:'#243e38',e:'#613f32',f:'#995834'})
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
  const forms={
   Wolf:['a.......a','aa.....aa','aba...aba','abbaaabba','abbcbcbba','aada.adaa','.accccca.','..acdac..','...aaa...'],
   Wraith:['....a....','...aba...','..abbba..','.abbbbba.','.abaaaba.','.adcdcda.','..abbba..','.abbabba.','aba.a.aba'],
   Ogre:['.c.....c.','.caaaaac.','.abbbbba.','abbcbcbba','abdabadba','abbbbbbba','.acdddca.','.abbbbba.','..aaaaa..']
  }
  const rows=forms[o.name]||['...aaa...','..abbba..','.abbbcba.','abbbbbcba','abdadabca','abbbbbbaa','.aaaaaaa.']
  sprite(x,y-(rows.length-7)*3,rows,{a:'#352235',b:color||'#e95647',c:o.name==='Wraith'?'#8ffff4':'#ffd287',d:'#fff8c5'},3)
  if(o.stun)spiral(x+13,y-10)
 }
 if(portrait){
  c.save();c.translate(-120,-69);scenery(c);c.restore()
  box(41,85,64,5,'#1e403a');c.save();c.scale(2,2);hero(22,10,p);c.restore()
  return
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
 for(let j=0;j<=height;j++)for(let i=0;i<=width;i++){
  const dx=i-Math.floor(width/2),dy=j-Math.floor(height/2)
  const k=wide?Game.at(i,j):Game.offset(p.k,dx,dy)
  const x=wide?i*42:(width/2+dx-.5)*42,y=wide?j*42:(height/2+dy-.5)*42
  const fog=!wide&&(Math.abs(dx)>4||Math.abs(dy)>4)
  if(k==null){box(x,y,42,42,'#123b4b');box(x+r(31),y+r(39),9,1,'#337184');continue}
  const [u,v]=Game.coords[k],t=w.tiles[k],d=Game.depth(k)
  seed=2371+k*73
  const [region,base,leaf,shade,light]=regions[d]
  box(x,y,42,42,base)
  for(let a=0;a<6;a++){
   let l=x+r(32),h=y+r(35)
   box(l,h,8,4,shade+'19');box(l+2,h-2,4,2,shade+'19')
   box(l,h+2,2,3,leaf);box(l+3,h+1,1,4,leaf)
   if(a===1){box(l,h,2,2,light);box(l+3,h-1,2,2,d>2?'#ff995d':'#fff1b0')}
  }
  if(d===4)for(let a=0;a<42;a+=2)box(x+a,y+17+Math.round(Math.sin((u*42+a)*.3)*4),3,2,'#ff773c')
  if(d===3)sprite(x+4,y+24,['..a..','.aba.','.aba.','aabba','..a..'],{a:'#553167',b:'#efb4ff'})
  if(v===12&&u>2&&u<12){
   box(x,y+16,42,11,d<2?'#d9b374':'#c48c58')
   for(let a=0;a<12;a++)box(x+r(38),y+16+r(10),3,1,'#95634177')
  }
  for(let b=0;b<30;b++)box(x+r(40),y+r(40),2,1,b%3?'#25452f42':'#fffca48c')
  if(u===7||u===17){
   for(let h=0;h<42;h++){
    const z=x+Math.round(6*Math.sin((v*42+h)/28))+10
    box(z,y+h,20,1,'#c0995b');box(z+2,y+h,16,1,'#278ea5');box(z+4,y+h,12,1,'#46c7c5')
    if(h%6===0)box(z+5+r(7),y+h,4,1,'#afe8d9')
   }
   if(v%4===0)for(let b=0;b<8;b++){box(x+b*5,y+14,5,14,'#643728');box(x+b*5,y+15,4,11,'#dcaa65')}
  }else if(r(4)&&k!==36&&!Game.gates.includes(k)){
   const ax=x+r(10),ay=y+(v===12?0:r(12))
   box(ax,ay+16,22,5,'#162a3140');tree(ax,ay,d)
   if(r(2)&&v!==12)tree(x+19,y+17,d)
  }
 if(fog){box(x,y,42,42,'#08272bb5');continue}
 if(k===36)sprite(x+2,y+2,['....a....','...aba...','..abbba..','.abbbbba.','accccccca','.deeeded.','.deddded.','.deddded.'],{a:'#74383a',b:'#de6535',c:'#81392a',d:'#614637',e:'#fff4ba'},3)
 if(Game.gates.includes(k))sprite(x+12,y+9,['...a...','..aba..','.abcba.','abcccba','.abcba.','..aba..','...a...'],{a:'#623b34',b:'#ffc444',c:'#ffffac'},3)

  if(t.m.length){
   monster(x+9,y+9,t.m[0])
   if(t.m.length>1){
    box(x+28,y+2,13,13,'#431d2d')
    c.fillStyle='#ffe5a0';c.font='bold 11px monospace';c.textAlign='center'
    c.fillText(String(t.m.length),x+34,y+12)
   }
  }
  if(t.loot.length){box(x+29,y+29,11,10,'#533326');box(x+30,y+30,9,4,'#ffda55')}
  if(Object.values(w.players).some(o=>o.id!==p.id&&o.h&&o.k===k))box(x+2,y+30,9,9,'#8b35ce')
  box(x,y,42,1,'#22312145');box(x,y,1,42,'#22312145')
  if(k===p.k||!wide&&Game.near(p.k,k)){
   c.strokeStyle=k===p.k?'#fffbe1':p.q?.i===k?'#ffbd23':'#fffde590';c.lineWidth=k===p.k||p.q?.i===k?3:1;c.strokeRect(x+2,y+2,38,38)
  }
  if(k===p.k){box(x+6,y+34,30,5,'#17263088');hero(x+7,y+5,p);if(!wide){box(x+15,y-7,12,3,'#fff1af');box(x+18,y-4,6,3,'#ffca54')}
  if(wide){c.lineWidth=5;c.strokeStyle='#ffde61';c.strokeRect(x-4,y-4,50,50)}}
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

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
 const width=n,height=n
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
 const pine=d!=null&&(x+y)%3===0
 const crown=pine?['.....a.....','....aca....','...accba...','..acbbbaa..','...abcba...','..acccbba..','.acbbabbba.','..abbcbaa..','.accbcbbba.','acbbbabbbba','.aaabbbaaa.']:['....aaa....','..aaccbaa..','.acccbccba.','.acbccbbba.','abbbaabbbba','aaccbcbbaba','acccbbacbba','abbabbcbbba','.ababbbaba.','..aaaabaa..']
 sprite(x,y-3,crown,{a:shade,b:leaf,c:light})
 sprite(x+6,y+15,['aeaea','.efa.','afeea'],{a:'#382c2b',e:'#885332',f:'#d69247'})
}

 function hero(x,y,o,flip=false){
  c.save();c.translate(x+(flip?27:0),y);if(flip)c.scale(-1,1)
  const eq=o.eq||o.appearance||[]
  const pal={a:'#241d2d',b:'#893c27',c:'#da712f',d:'#ffca91',e:'#fff4d1',f:'#ad5936',g:'#56879c',h:'#aadce1',i:'#f8bf45',j:'#3a4b65'}
  sprite(0,0,['...aa..aa....','..accaaaba...','.accccccbaaa.','acccbcccbcba.','abbcbabbbbba.','.abadeddada..','.abaddaddda..','..afdddddfa..','...aafffaa...','..aeeiieeea..','.aeeaegeaeea.','.addafffaada.','.aaaaiiiaaaa.','...affaffa...','...ajjajja...','..aaaa.aaaa..'],pal)
  if(eq[2]!=null)sprite(0,0,['....aaaaa....','..aahhhggaa..','.ahhehhgggga.','.ahhhgggjjja.','.aiiiiiiigga.','.aga.....aga.'],pal)
  if(eq[3]!=null)sprite(2,17,['..ahhahha..','.ahhggigha.','..ahgggja..','..ajjjjja..'],pal)
  if(eq[4]!=null)sprite(6,26,['aggagga','ajjajja'],pal)
  if(eq[5]!=null)for(const u of [2,18])sprite(u,21,['ahga','agga','aaa.'],pal)
  if(eq[6]!=null)for(const u of [5,14])sprite(u,27,['.hga','ahga','aaaa'],pal)
  if(eq[0]===0)sprite(20,7,['...a...','..aea..','..aeha.','..aeha.','..aeha.','..ahga.','.aiiia.','..afa..','..aia..'],pal)
  if(eq[1]===1)sprite(-2,17,['.aaaaa.','aiiiiia','aifffia','aififia','aifffia','.aiiia.','..aaa..'],pal)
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
  const shade={Slime:'#b3354a',Wolf:'#565480',Wraith:'#7345a0',Ogre:'#50713e'}[o.name]||'#ad3640'
  const detailed=rows.map((row,j)=>[...row].map((v,i)=>v==='b'&&(i>=6||rows[j+1]?.[i]==='a')?'s':v).join(''))
  const top=y-(rows.length-7)*3
  box(x+1,y+19,25,3,'#1b203b55')
  sprite(x,top,detailed,{a:'#291e35',s:shade,b:color||'#e95647',c:o.name==='Wraith'?'#8ffff4':'#ffd287',d:'#fff8c5'},3)
  if(o.name==='Wolf'||o.name==='Ogre'){
   for(const dx of [6,18]){box(x+dx,top+14,3,2,'#ffdf80');box(x+dx,top+19,2,3,'#fffbde')}
   box(x+12,top+17,3,2,'#341f31')
  }else if(o.name==='Wraith'){
   for(const dx of [0,24]){box(x+dx,top+12,3,6,'#56d3cd');box(x+dx,top+10,2,3,'#dafffc')}
  }else{box(x+7,top+6,5,2,'#fff6d8');box(x+5,top+8,2,2,'#ffda99');box(x+11,top+16,5,1,'#912b45')}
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
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const dx=i-Math.floor(width/2),dy=j-Math.floor(height/2)
  const k=wide?Game.at(i,j):Game.offset(p.k,dx,dy)
  const x=wide?i*42:(width/2+dx-.5)*42,y=wide?j*42:(height/2+dy-.5)*42
  if(k==null){
   seed=2371+(Game.coords[p.k][0]+dx+10)*137+(Game.coords[p.k][1]+dy+10)*773
   box(x,y,42,42,'#123b4b')
   for(let z=0;z<7;z++){const a=x+r(31),b=y+r(39);box(a,b,9,2,'#195369');box(a+3,b,4,1,'#3992a0')}
   for(const [sx,sy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    if(Game.offset(p.k,dx+sx,dy+sy)==null)continue
    for(let a=0;a<42;a+=3){
     const h=5+r(3)
     for(const [w,col] of [[h+5,'#237f92'],[h+2,'#51c9be'],[h,'#e0ffdf'],[h-2,'#dbb87c']])
      box(x+(sx>0?42-w:sx?0:a),y+(sy>0?42-w:sy?0:a),sx?w:3,sy?w:3,col)
    }
   }
   continue
  }
  const [u,v]=Game.coords[k],t=wide?null:w.tiles[k],d=Game.depth(k)
  seed=2371+k*73
  const [region,base,leaf,shade,light]=regions[d]
  box(x,y,42,42,base)
  const tufts=2+r(5)
  for(let a=0;a<tufts;a++){
   let l=x+r(32),h=y+r(35)
   box(l,h,8,4,shade+'19');box(l+2,h-2,4,2,shade+'19')
   box(l,h+2,2,3,leaf);box(l+3,h+1,1,4,leaf)
   box(l+5,h+2,2,2,light)
   if(!r(6)){box(l,h,2,2,light);box(l+3,h-1,2,2,d>2?'#ff995d':'#fff1b0')}
   if(!r(8)){box(l,h+2,7,3,shade);box(l+1,h,5,3,'#96a18a');box(l+2,h,3,1,'#ece4bb')}
  }
  if(d===4)for(let a=0;a<42;a+=2)box(x+a,y+17+Math.round(Math.sin((u*42+a)*.3)*4),3,2,'#ff773c')
  if(d===3)sprite(x+4,y+24,['..a..','.aba.','.aba.','aabba','..a..'],{a:'#553167',b:'#efb4ff'})
  if(v===12&&u>2&&u<12){
   for(let a=0;a<42;a+=3){
    const top=14+r(4),bottom=26+r(4)
    box(x+a,y+top,3,bottom-top,'#b68952')
    box(x+a,y+top+1,3,bottom-top-2,d<2?'#e3be79':'#d29759')
   }
   for(let a=0;a<12;a++)box(x+r(38),y+16+r(10),3,1,'#95634177')
  }
  for(let b=0;b<30;b++)box(x+r(40),y+r(40),2,1,b%3?'#25452f42':'#fffca48c')
  if(u===7||u===17){
   for(let h=0;h<42;h++){
    const z=x+Math.round(6*Math.sin((v*42+h)/28))+10
    box(z,y+h,22,1,'#996543');box(z+1,y+h,20,1,'#eac88b');box(z+3,y+h,16,1,'#d3ffdf');box(z+4,y+h,14,1,'#49c6c3');box(z+7,y+h,8,1,'#278ea5')
    if(h%6===0)box(z+5+r(7),y+h,4,1,'#afe8d9')
   }
   if(v%4===0)for(let b=0;b<7;b++){const a=x+b*6;box(a,y+13,6,16,'#593633');box(a,y+14,5,13,b%2?'#c7864c':'#dcaa65');box(a,y+14,1,12,'#ffe599');for(const h of [15,25])box(a+2,y+h,2,1,'#693d2b')}
  }else if(r(4)&&!Game.gates.includes(k)){
   const ax=x+r(10),ay=y+(v===12?0:r(12))
   box(ax,ay+16,22,5,'#162a3140');tree(ax,ay,d)
   if(r(2)&&v!==12)tree(x+19,y+17,d)
  }
  if(Game.gates.includes(k))sprite(x+9,y+6,['....a....','...aba...','..abcba..','.abcecba.','abcececba','.abcecba.','..abcba..','...aba...','..aaaaa..'],{a:'#623b34',b:'#ffad32',c:'#ffffac',e:'#fffefa'},3)

  if(!wide&&t.m.length){
   monster(x+9,y+9,t.m[0])
   if(t.m.length>1){
    box(x+28,y+2,13,13,'#431d2d')
    c.fillStyle='#ffe5a0';c.font='bold 11px monospace';c.textAlign='center'
    c.fillText(String(t.m.length),x+34,y+12)
   }
  }
  if(!wide){
  if(t.loot.some(l=>l.bag.length))sprite(x+26,y+27,['.aaaaa.','aibbbia','aibbbia','aaieiaa','afiiifa','aaaaaaa'],{a:'#422337',i:'#ffbe42',b:'#c06730',e:'#fff4b2',f:'#823526'})
  }
  if(!wide&&k!==p.k){const other=Object.values(w.players).find(o=>o.id!==p.id&&o.h&&o.k===k);if(other){hero(x+7,y+5,other);box(x+14,y+2,12,3,'#bb84ff')}}
  box(x,y,42,1,'#22312145');box(x,y,1,42,'#22312145')
  if(!wide&&(k===p.k||Game.near(p.k,k))){
   c.strokeStyle=p.walkTo===k?'#28f8ff':k===p.k?'#fffbe1':p.q?.a==='move'&&p.q.i===k?'#ffbd23':'#fffde590';c.lineWidth=p.walkTo===k?4:k===p.k||p.q?.a==='move'&&p.q.i===k?3:1;c.strokeRect(x+2,y+2,38,38)
  }
  if(!wide&&k===p.k){
   box(x+6,y+34,30,5,'#17263088');hero(x+7,y+5,p)
   box(x+15,y-7,12,3,'#fff1af');box(x+18,y-4,6,3,'#ffca54')
  }
 }
 if(wide){
  const [u,v]=Game.coords[p.k],x=u*42,y=v*42
  box(x,y,42,42,'#102735')
  box(x+3,y+3,36,36,'#ffda55')
  box(x+7,y+7,28,28,'#102735')
  sprite(x+11,y+11,['..a..','.aaa.','aaaaa','.aaa.','..a..'],{a:'#fffad7'},4)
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

function drawItem(c,n,x=0){
 const shapes=[
  '.......ww/. .....whg/.....whg/....whg/g..whg/.gwhg/..gg/.b.gg/b...g',
  '..ggggg/.ghhhhhg/gjhhhhhgg/gjjwwhjjg/gjjwg peeg/gjjjwjjjg/.gjjjjjg/..gjjjg/...ggg',
  '..ggggg/.ghwwwhg/ghhhhheeg/ghhheeeeg/ggggggggg/ghe...ehg/ge.....eg',
  '.hh...hh/whhggghhe/hhhhhheee/..whhhe/..hhhee/..ggggg/..eeeee',
  '.ggggggg/.bbbbbbf/.bbbbbbf/.bbbfbbf/.bbf.bbf/.bbf.bbf/.fff.fff',
  '..h.h.h/.hhwhhhe/.hhwhhhe/.hhhhhee/hhhhhhee/.hhhhhe/..ggggg/..eeeee',
  '...ggggg/...hhhee/...hhhee/...gggge/..hhhhee/.hhhhhhe/eeeeeeee',
  '...ggg/..grrrg/.grwrrrg/.grrrrfg/.grrrffg/..gfffg/...ggg',
  '.ggggggg/.wh...wh/.wh...wh/.wh...wh/..h...h/..h...h/...h.h',
  '....r/...rr/...rrr.r/.rrrgrrr/.rrgggrr/rrggwggfr/.rggwggf/..fffff',
  '...phhh/..phh/.phh/.phh/.pph...h/.pphhhh/..pppp',
  '....g/...ghg/..ghwhg/.ghppphg/ghpw pwphg/.ghppphg/..ghwhg/...ghg/....g',
  '....h/...hh/...hhe/..hhhee/.hwhheee/hwhhheeee/hhhheeeee/.hheeeee/..heeee',
  '.......h/.....hhhe/...hhhhe/..hwhhe/.hwhheee/..hhe/.hhheee/.he/h',
  '.rrr.rrr/rwwrrrffr/rwrrrrrfr/rrrrrrrff/.rrrrrff/..rrrff/...rrf/....f'
 ]
 const colors={w:'#fffbd7',h:'#a2ecf8',e:'#527997',g:'#ffc050',j:'#37527a',p:'#bf83ff',r:'#ff6042',b:'#cd804a',f:'#873f39'}
 shapes[n].replaceAll(' ','').split('/').forEach((row,y)=>[...row].forEach((v,i)=>{
  if(v!=='.'){c.fillStyle=colors[v];c.fillRect(x+i+1,y+1,1,1)}
 }))
}

// Winged turn medallion. Five frames share a 56 × 32 pixel grid.
function drawClock(c,n,offset=0){
 const glyph=['','00110/01110/10110/00110/00110/00110/11111',
 '11110/00011/00011/01110/11000/11000/11111',
 '11110/00011/00011/01110/00011/00011/11110',
 '11011/11011/11011/11111/00011/00011/00011',
 '11111/11000/11000/11110/00011/00011/11110'][n]
 const ink='#071520',bronze='#985126',gold='#e6a749',shine='#fff2aa'
 const hot=n===1,accent=hot?'#ff643b':n===2?'#ffb83d':'#4ce3cd'
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(offset+x,y,w,h)}
 function pair(x,y,w,h,col){rect(x,y,w,h,col);rect(56-x-w,y,w,h,col)}
 // Layered feathers and enamel tips.
 for(let i=2;i>=0;i--){
  const x=i*3,y=6+i*5
  for(let j=0;j<5;j++){
   pair(x+j,y+j,19-x-j,3,ink)
   pair(x+j+1,y+j,17-x-j,1,j===0?shine:j===1?gold:bronze)
  }
  pair(x+4,y+2,13-x,1,i===0?accent:'#387e82')
 }
 for(const [r,col] of [[15,ink],[14,bronze],[13,gold],[12,shine],[11,ink],[10,'#20505a'],[9,hot?'#59293a':'#102c3a']]){
  for(let y=-r;y<=r;y++){
   const w=Math.min(r+1,Math.floor(r*1.42)-Math.abs(y)+1)
   rect(28-w,15+y,w*2,1,col)
  }
 }
 for(const x of [14,41]){
  rect(x-1,13,3,5,ink);rect(x-2,14,5,3,ink)
  rect(x-1,15,3,1,accent);rect(x,14,1,3,shine)
 }
 for(const dy of [1,0])glyph.split('/').forEach((row,y)=>[...row].forEach((v,x)=>{
  if(v==='1')rect(23+x*2,7+y*2+dy,2,2,dy?'#934727':y<2?'#fffde6':y<5?shine:hot?'#ff7547':'#ffcb58')
 }))
 rect(17,23,22,5,ink)
 for(let i=0;i<5;i++){
  const x=18+i*4
  rect(x,24,3,3,i<n?accent:'#31505a')
  if(i<n)rect(x,24,2,1,'#ffffda')
 }
 rect(26,1,4,3,ink);rect(27,1,2,2,accent)
}

// A sword and torn pennant above the valley at sunset.
function drawMemorial(c){
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const sky=['#25213e','#393054','#5e375a','#944863','#c25c60','#e57b61','#f29d6d','#ffc683']
 sky.forEach((col,i)=>box(0,i*7,240,72-i*7,col))
 for(let i=0;i<38;i++)box(i*83%240,i*47%29,1,1,'#ffdfa1')
 for(let y=-17;y<=17;y++){
  const r=Math.round(Math.sqrt(289-y*y))
  box(120-r,33+y,2*r,1,'#ffe2a0')
 }
 for(let i=0;i<3;i++)for(let x=0;x<240;x+=2){
  const y=Math.round(41+i*9+Math.sin(x/11+i)*4+Math.cos(x/5)*2-Math.abs(x-120)*.13)
  box(x,y,2,72-y,['#83405b','#472e4b','#221e36'][i])
 }
 for(let i=0;i<46;i++){
  const x=i*6,h=6+Math.floor(Math.abs(120-x)*.23)+i*11%8
  for(let j=0;j<h;j++){
   const w=Math.floor(j/5+j%6/3)
   box(x-w,65-h+j,w*2+1,1,'#101929')
  }
 }
 for(let x=0;x<240;x+=2)box(x,Math.min(66,51+Math.floor(Math.abs(x-120)*.22))+x%6,2,21,'#101929')
 box(117,25,6,30,'#231e32');box(118,26,2,25,'#fff1c4');box(120,26,2,25,'#9aa4b9')
 box(118,11,4,13,'#321f31');box(117,10,6,4,'#ffcd70')
 box(108,23,24,4,'#402538');box(109,23,22,2,'#ffcb66')
 for(let i=0;i<36;i++){
  const y=18+Math.round(Math.sin(i/5)*2)
  box(119-i,y,1,6-i%3,'#952d45');box(119-i,y,1,1,'#ff7461')
 }
 for(let i=0;i<26;i++)box(60+i*37%120,55+i*7%16,2,1,'#9b534b')
}

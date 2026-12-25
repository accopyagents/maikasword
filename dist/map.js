function draw(w,p){
const c=document.querySelector('canvas').getContext('2d')
let seed=2371,r=n=>{seed=seed*16807%2147483647;return seed%n}
function box(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
function sprite(x,y,rows,pal,z=2){
 rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!='.')box(x+i*z,y+j*z,z,z,pal[v])}))
}
function tree(x,y){
 sprite(x,y,['....aa....','..aabba...','.abbccba..','.abcccbaa.','abcbbcbbba','abbabbabba','.aaabbbda.','..ddadda..','....ef....','....ef....'],{a:'#255341',b:'#43853b',c:'#92bf3e',d:'#243e38',e:'#613f32',f:'#995834'})
}
for(let k=0;k<81;k++){
 let x=k%9*42,y=Math.floor(k/9)*42,d=Game.depth(k)
 box(x,y,42,42,['#b4d858','#99c850','#83b253','#749557','#89665a'][d])
 for(let j=0;j<36;j++){let u=x+r(40),v=y+r(40);box(u,v,2,1,j%3?'#42672f44':'#fbff9e77');if(j===1)box(u,v,2,2,'#ffefad')}
}
for(let y=0;y<378;y++){
 let x=112+Math.round(Math.sin(y/39)*18+Math.cos(y/11)*3)
 ;['#99613f','#e0a56b','#2386a4','#45d6e0'].forEach((v,i)=>box(x+2*i,y,27-i*4,1,v))
 if(y%4===0)box(x+r(14)+5,y,6,1,'#a3faf3')
}
for(let y of [60,186,311])for(let i=0;i<11;i++){
 let x=99+Math.round(Math.sin(y/39)*18)+i*5
 box(x,y-6,5,15,'#724738');box(x,y-5,4,12,'#e3b375')
}
for(let k=0;k<81;k++){
 let x=k%9*42,y=Math.floor(k/9)*42,t=w.tiles[k]
 if(k%9!==2&&r(4)!==0){tree(x+r(7),y+r(8));if(r(2))tree(x+17,y+13)}
 if(k===36)sprite(x+2,y+2,['....a....','...aba...','..abbba..','.abbbbba.','accccccca','.deeeded.','.deddded.','.deddded.'],{a:'#74383a',b:'#de6535',c:'#81392a',d:'#614637',e:'#fff4ba'},3)
 if(Game.gates.includes(k))sprite(x+12,y+9,['...a...','..aba..','.abcba.','abcccba','.abcba.','..aba..','...a...'],{a:'#623b34',b:'#ffc444',c:'#ffffac'},3)
 if(t.m.length)sprite(x+23,y+3,['..aaa..','.abbba.','abcbcba','abdbdba','.aaaaa.'],{a:'#692b35',b:'#f05b42',c:'#fff1bf',d:'#321d2e'})
 if(t.loot.length){box(x+31,y+30,9,8,'#5d3424');box(x+32,y+31,7,3,'#ffda55')}
 if(Object.values(w.players).some(o=>o.id!==p.id&&o.h&&o.k===k))box(x+3,y+31,8,8,'#9533be')
 box(x,y,42,1,'#23382e50');box(x,y,1,42,'#23382e50')
 if(Game.near(p.k,k)){c.strokeStyle='#ffffbccc';c.lineWidth=1;c.strokeRect(x+1.5,y+1.5,39,39)}
}
let x=p.k%9*42,y=Math.floor(p.k/9)*42
c.lineWidth=3;c.strokeStyle='#fffde6';c.strokeRect(x+2,y+2,38,38)
sprite(x+7,y+5,['...aaa...','..abbba..','.abcbbba.','.addddda.','.adede da.'.replace(' ',''),'.afffffa.','afgbbg gfa'.replace(' ',''),'aagbbggaa','..aaaaa..','..aa.aa..'],{a:'#263041',b:'#96d5ec',c:'white',d:'#473133',e:'#fff2bd',f:'#ee5035',g:'#3e679e'},3)
}

const http=require('node:http'),fs=require('node:fs'),G=require('./dist/game.js')
let w=G.world(),sessions=new Map(),id=1000000,end=Date.now()+5000
setInterval(()=>{G.pulse(w);end=Date.now()+5000},5000)
http.createServer(async(req,res)=>{
 try{
 let path=req.url.split('?')[0]
 if(req.method==='GET'&&['/','/index.html','/game.js','/map.js','/ui.js','/logo.png','/style.css'].includes(path)){
 res.setHeader('Content-Type',path.endsWith('.png')?'image/png':path.endsWith('.css')?'text/css':path.endsWith('.js')?'text/javascript':'text/html; charset=utf-8')
 return res.end(fs.readFileSync(__dirname+'/dist'+(path==='/'?'/index.html':path)))
 }
 if(req.method!=='POST'||path!=='/play'||req.headers['content-type']!=='application/json')return res.writeHead(404).end()
 let data=''
 for await(let s of req){data+=s;if(data.length>1024)throw Error()}
 let {key,a,i}=JSON.parse(data)
 if(typeof key!=='string'||key.length!==36)throw Error()
 if(!sessions.has(key))sessions.set(key,G.spawn(w,++id).id)
 let n=sessions.get(key),p=w.players[n]
 if(a==='reset'&&!p.h)G.spawn(w,n,p.vault)
 else if(['equip','take','store','off'].includes(a))G.gear(p,a,i)
 else if(['invite','accept','decline','leaveParty'].includes(a))G.party(w,p,a,i)
 else if(['fight','hit','parry','run','move','loot','bank','skill','wait'].includes(a)&&Number.isInteger(i)&&G.allowed(w,p,a,i))p.q={a,i}
 let players={}
 for(let o of Object.values(w.players))players[o.id]=o===p?p:{id:o.id,h:o.h,k:o.k,stun:o.stun,dex:G.stats(o).dex}
 res.setHeader('Content-Type','application/json')
 res.end(JSON.stringify({world:{...w,invite:w.invites?.[n],invites:undefined,players},id:n,left:end-Date.now()}))
 }catch{res.writeHead(400).end()}
}).listen(8787,'127.0.0.1',()=>console.log('http://127.0.0.1:8787/?shared'))

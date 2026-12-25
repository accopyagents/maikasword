import {removeIdle,prepareWorld,trackGuests, transferGuest, expandRoom, createRoom, join, leave, submit, expireRounds, tick, view} from './room.mjs'

const base='https://mihknimofaneigopbznv.supabase.co'
const apikey='sb_publishable_BL-z5Fyq05AVd8v81G3y_w_XS6yevVx'
interface Env { WORLD: DurableObjectNamespace; SAVE_TOKEN?: string }
type Peer = {uid?:string; expires:number; loading?:boolean; turn?:number; count?:number}

export default {
  fetch(req:Request,env:Env) {
    const url=new URL(req.url)
    if(url.pathname==='/online'&&req.method==='GET')return env.WORLD.get(env.WORLD.idFromName('greenreach')).fetch(req)
    if (url.pathname!=='/world') return new Response('Not found',{status:404})
    if (req.headers.get('Origin')!==url.origin) return new Response('Forbidden',{status:403})
    if (req.headers.get('Upgrade')?.toLowerCase()!=='websocket') return new Response('WebSocket required',{status:426})
    return env.WORLD.get(env.WORLD.idFromName('greenreach')).fetch(req)
  }
}

async function authenticate(token:string) {
  if (!token || typeof token!=='string') throw Error()
  const response=await fetch(base+'/auth/v1/user',{
    headers:{apikey,Authorization:'Bearer '+token},signal:AbortSignal.timeout(6000)
  })
  if (!response.ok) throw Error()
  const {id,app_metadata,email,identities}=await response.json<any>()
  const google=!!identities?.some((i:any)=>i.provider==='google')
  const guest=!google&&app_metadata?.guest===true&&/^ranger[0-9a-f]{12}@guest\.maikasword\.invalid$/.test(email)
  // Read expiry only after checking the exact access token with Supabase.
  const encoded=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')
  const {exp,sub}=JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length/4)*4,'=')))
  if (!id || sub!==id || !Number.isSafeInteger(exp) || exp*1000<=Date.now()) throw Error()
  return {uid:id,expires:exp*1000,guest,google}
}
async function guestRpc(name:string,body:object,token?:string){
 const headers:Record<string,string>={apikey,'Content-Type':'application/json'}
 if(token)headers.Authorization='Bearer '+token
 const response=await fetch(base+'/rest/v1/rpc/maisword_'+name,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(4500)})
 if(!response.ok)throw Error('Guest lifecycle unavailable')
 return response.json()

}

function end(ws:WebSocket,code:number,error:string) {
  try { ws.send(JSON.stringify({error})); ws.close(code,error) } catch {}
}

export class Greenreach {
  private ctx:DurableObjectState
  private env:Env
  private r!:ReturnType<typeof createRoom> & {expired?:Record<string,boolean>;guests:Record<string,{lease:string;until:number;claimed?:boolean;snapshot?:any}>}
  constructor(ctx:DurableObjectState,env:Env) {
    this.ctx=ctx
    this.env=env
    ctx.blockConcurrencyWhile(async()=>{
      this.r=await ctx.storage.get<ReturnType<typeof createRoom>>('room') ?? createRoom()
      this.r.guests??={}
      expandRoom(this.r)
    })
  }
  private async sync(player:string,snapshot:unknown=null) {
    const storage=this.ctx.storage
    const key='character:'+player
    const local=await storage.get<{revision:number}>(key)
    if (!this.env.SAVE_TOKEN) {
      if (!snapshot) return local ?? {revision:0}
      const state=snapshot as {revision:number}
      if (local && local.revision>=state.revision) return local
      await storage.put(key,state)
      return state
    }
    // When cloud sync is configured, import any durable local save on first join.
    if (!snapshot && local) snapshot=local
    const res=await fetch(base+'/rest/v1/rpc/maika_sync',{
      method:'POST',headers:{apikey,'Content-Type':'application/json'},
      body:JSON.stringify({player,credential:this.env.SAVE_TOKEN,snapshot}),
      signal:AbortSignal.timeout(4000)
    })
    if (!res.ok) throw Error()
    const saved=await res.json<{revision:number}>()
    if (!saved || !Number.isSafeInteger(saved.revision)) throw Error()
    if (local && saved.revision>=local.revision) await storage.delete(key)
    return saved
  }
  private peers() {
    return this.ctx.getWebSockets().filter(ws=>ws.readyState===1)
  }
  private connected(){
    return new Set(this.peers().map(ws=>ws.deserializeAttachment() as Peer).filter(p=>p.uid&&p.expires>Date.now()).map(p=>p.uid))
  }
  private send(ws:WebSocket) {
    const peer:Peer=ws.deserializeAttachment()
    if (!peer.uid || peer.expires<=Date.now()) return
    const snapshot=view(this.r,peer.uid,Math.max(0,this.r.deadline-Date.now()))
    if (snapshot) try { ws.send(JSON.stringify({...snapshot,serverNow:Date.now(),online:this.connected().size,guest:!!this.r.guests[peer.uid]})) } catch {}
  }
  private broadcast() {
    for (const ws of this.peers()) this.send(ws)
  }
  private async commit() {
    const r=this.r
    // Same-turn storage writes are committed atomically before socket output.
    trackGuests(r,this.connected(),Date.now())
    let next=r.deadline || (this.peers().length ? Date.now()+12000 :
      Object.keys(r.pending).length ? Date.now()+30000 : 0)
    for(const f of Object.values(r.world.fights||{}) as {ends?:number}[])if(f.ends)next=Math.min(next||Infinity,f.ends)
    for(const until of Object.values(r.departing) as number[])if(typeof until==="number")next=Math.min(next||Infinity,until)
    for(const g of Object.values(r.guests))if(g.until)next=Math.min(next||Infinity,Math.max(Date.now()+1000,g.until))
    const storage=this.ctx.storage
    await Promise.all([storage.put('room',r),next ? storage.setAlarm(next) : storage.deleteAlarm()])
  }
  private advance() {
    const r=this.r, now=Date.now()
    const removed=removeIdle(r,now)
    if (!r.deadline || now<r.deadline) return expireRounds(r,now)||removed
    const online=new Set(this.peers().map(ws=>ws.deserializeAttachment() as Peer)
      .filter(p=>p.expires>now).map(p=>p.uid))
    for (const uid of Object.keys(r.users)) if (!online.has(uid)) leave(r,uid,now)
    tick(r,now)
    r.deadline=Object.keys(r.users).length ? now+5000 : 0
    return true
  }
  async fetch(req:Request) {
    if(new URL(req.url).pathname==='/online')return Response.json({online:this.connected().size},{headers:{'Cache-Control':'no-store'}})
    if (this.peers().length>=48) return new Response('World full',{status:503})
    const [client,ws]=Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(ws)
    ws.serializeAttachment({expires:Date.now()+12000})
    if (!this.r.deadline && await this.ctx.storage.getAlarm()===null)
      await this.ctx.storage.setAlarm(Date.now()+12000)
    return new Response(null,{status:101,webSocket:client})
  }
  async webSocketMessage(ws:WebSocket,data:string|ArrayBuffer) {
    const peer:Peer=ws.deserializeAttachment()
    if (peer.expires<=Date.now()) return end(ws,4003,'Session expired')
    if (typeof data!=='string' || data.length>(peer.uid ? 256 : 8192)) return end(ws,4002,'Invalid message')
    let msg
    try { msg=JSON.parse(data) } catch { return end(ws,4002,'Invalid request') }
    if (!peer.uid) {
      if (peer.loading) return
      ws.serializeAttachment({...peer,loading:true})
      let identity,source
      try {
        identity=await authenticate(msg?.token)
        if(msg.claim){
          source=await authenticate(msg.claim)
          if(!identity.google||!source.guest||source.uid===identity.uid)throw Error()
        }
      }
      catch { return end(ws,4003,'Sign in again') }
      await this.ctx.blockConcurrencyWhile(async()=>{
        const {uid}=identity
        const r=this.r
        // Resolve a departing seat before looking up the latest persisted save.
        if (this.advance()) {
          await this.commit()
          this.broadcast()
        }
        const guest=r.guests[uid]
        if(guest?.claimed||guest?.until&&guest.until<=Date.now())return end(ws,4003,'Guest expired')
        let save
        if (!r.users[uid] && !r.pending[uid]) {
          if (Object.keys(r.pending).length>=48) return end(ws,4010,'Save service busy')
          try { save=guest?.snapshot??await this.sync(uid) }
          catch { return end(ws,4010,'Cannot load character') }
        }
        if (ws.readyState!==1 || identity.expires<=Date.now()) return end(ws,4003,'Session expired')
        if(identity.guest&&!guest){
          try{
            const lease=await guestRpc('claim_guest',{},msg.token)
            if(typeof lease!=='string')throw Error()
            r.guests[uid]={lease,until:0,snapshot:save}
          }catch{return end(ws,4010,'Guest setup unavailable')}
        }
        let username
        const now=Date.now()
        if(source&&!transferGuest(structuredClone(r),source.uid,uid,save,now))return end(ws,4009,'Existing progress or expired guest.')
        try{
          username=await guestRpc('name',source?{guest_ticket:r.guests[source.uid].lease}:{chosen:typeof msg.name==='string'?msg.name:null},msg.token)
        }catch{
          await this.commit()
          return end(ws,4010,'Username service unavailable')
        }
        if(!username){
          await this.commit()
          if(source)return end(ws,4009,'This Google account already has a character.')
          ws.send(JSON.stringify({chooseName:true,taken:!!msg.name}))
          return ws.close(4008,'Choose a name')
        }
        if(source)transferGuest(r,source.uid,uid,save,now)
        for (const old of this.peers()) if (old!==ws && (old.deserializeAttachment()?.uid===uid||source&&old.deserializeAttachment()?.uid===source.uid))
          end(old,4001,'Signed in elsewhere')
        ws.serializeAttachment(identity)
        const id=join(r,uid,save)
        r.world.players[id].username=username
        if(!r.deadline)prepareWorld(r)
        if (!r.deadline) r.deadline=Date.now()+5000
        await this.commit()
        this.broadcast()
      })
      return
    }
    const r=this.r
    if (peer.turn!==r.world.turn) {peer.turn=r.world.turn;peer.count=0}
    peer.count=(peer.count??0)+1
    ws.serializeAttachment(peer)
    if (peer.count>20) return end(ws,4002,'Too many requests')
    const advanced=this.advance()
    const player=r.world.players[r.users[peer.uid]]
    const battle=r.world.fights?.[player?.k]
    const accepted=submit(r,peer.uid,msg)
    if (advanced || accepted) await this.commit()
    if (advanced || (accepted && !!battle) || (accepted && ['fight','invite','accept','decline','leaveParty','transfer','equip','off','reset'].includes(msg.a))) this.broadcast()
    else this.send(ws)
  }
  async webSocketClose(ws:WebSocket,code:number){
    const uid=ws.deserializeAttachment()?.uid
    try {ws.close(code)}catch{}
    if(!uid||this.peers().some(other=>other!==ws&&other.deserializeAttachment()?.uid===uid))return
    leave(this.r,uid)
    await this.commit()
    this.broadcast()
  }
  async webSocketError(ws:WebSocket){await this.webSocketClose(ws,1011)}
  async alarm() {
    for (const ws of this.peers()) if (ws.deserializeAttachment().expires<=Date.now())
      end(ws,4003,'Session expired')
    const advanced=this.advance()
    await this.commit()
    if (advanced) this.broadcast()
    // External saves run outside turn resolution. Clear only the exact version
    // acknowledged, since another action can enter while fetch is in flight.
    const r=this.r
    for(const [uid,g] of Object.entries(r.guests)){
      if(!g.until||g.until>Date.now()||(r.users[uid]&&!r.departing[uid]))continue
      g.claimed=true
      try{
        await guestRpc('expire_guest',{lease:g.lease})
        await this.ctx.storage.delete('character:'+uid)
        if(r.users[uid]){r.expired??={};r.expired[uid]=true}
        delete r.pending[uid]
        delete r.guests[uid]
      }catch{g.until=Date.now()+30000}
      await this.commit()
    }
    const entries=Object.entries(r.pending).slice(0,24)
    await Promise.all(entries.map(async ([uid,p]:[string,any])=>{
      try {
        if(r.guests[uid]){
          r.guests[uid].snapshot=p
          delete r.pending[uid]
          return
        }
        const saved=await this.sync(uid,p)
        if (saved.revision===p.revision && r.pending[uid]?.revision===p.revision)
          delete r.pending[uid]
      } catch { /* A later alarm retries the persisted snapshot. */ }
    }))
    if (entries.length) {
      await this.commit()
      for (const ws of this.peers()) {
        const uid=ws.deserializeAttachment().uid
        if (entries.some(([key])=>uid===key) && !r.pending[uid]) this.send(ws)
      }
    }
  }
}

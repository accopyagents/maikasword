import {expandRoom, createRoom, join, leave, act, tick, view} from './room.mjs'

const base='https://mihknimofaneigopbznv.supabase.co'
const apikey='sb_publishable_BL-z5Fyq05AVd8v81G3y_w_XS6yevVx'
interface Env { WORLD: DurableObjectNamespace; SAVE_TOKEN?: string }
type Peer = {uid?:string; expires:number; loading?:boolean; turn?:number; count?:number}

export default {
  fetch(req:Request,env:Env) {
    const url=new URL(req.url)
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
  const {id}=await response.json<{id:string}>()
  // Read expiry only after checking the exact access token with Supabase.
  const encoded=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')
  const {exp,sub}=JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length/4)*4,'=')))
  if (!id || sub!==id || !Number.isSafeInteger(exp) || exp*1000<=Date.now()) throw Error()
  return {uid:id,expires:exp*1000}
}

function end(ws:WebSocket,code:number,error:string) {
  try { ws.send(JSON.stringify({error})); ws.close(code,error) } catch {}
}

export class Greenreach {
  private ctx:DurableObjectState
  private env:Env
  private r!:ReturnType<typeof createRoom>
  constructor(ctx:DurableObjectState,env:Env) {
    this.ctx=ctx
    this.env=env
    ctx.blockConcurrencyWhile(async()=>{
      this.r=await ctx.storage.get<ReturnType<typeof createRoom>>('room') ?? createRoom()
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
  private send(ws:WebSocket) {
    const peer:Peer=ws.deserializeAttachment()
    if (!peer.uid || peer.expires<=Date.now()) return
    const snapshot=view(this.r,peer.uid,Math.max(0,this.r.deadline-Date.now()))
    if (snapshot) try { ws.send(JSON.stringify(snapshot)) } catch {}
  }
  private broadcast() {
    for (const ws of this.peers()) this.send(ws)
  }
  private async commit() {
    const r=this.r
    // Same-turn storage writes are committed atomically before socket output.
    const next=r.deadline || (this.peers().length ? Date.now()+12000 :
      Object.keys(r.pending).length ? Date.now()+30000 : 0)
    const storage=this.ctx.storage
    await Promise.all([storage.put('room',r),next ? storage.setAlarm(next) : storage.deleteAlarm()])
  }
  private advance() {
    const r=this.r, now=Date.now()
    if (!r.deadline || now<r.deadline) return false
    const online=new Set(this.peers().map(ws=>ws.deserializeAttachment() as Peer)
      .filter(p=>p.expires>now).map(p=>p.uid))
    for (const uid of Object.keys(r.users)) if (!online.has(uid)) leave(r,uid)
    tick(r,now)
    r.deadline=Object.keys(r.users).length ? now+5000 : 0
    return true
  }
  async fetch() {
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
      let identity
      try { identity=await authenticate(msg?.token) }
      catch { return end(ws,4003,'Sign in again') }
      await this.ctx.blockConcurrencyWhile(async()=>{
        const {uid}=identity
        const r=this.r
        // Resolve a departing seat before looking up the latest persisted save.
        if (this.advance()) {
          await this.commit()
          this.broadcast()
        }
        let save
        if (!r.users[uid] && !r.pending[uid]) {
          if (Object.keys(r.pending).length>=48) return end(ws,4010,'Save service busy')
          try { save=await this.sync(uid) }
          catch { return end(ws,4010,'Cannot load character') }
        }
        if (ws.readyState!==1 || identity.expires<=Date.now()) return end(ws,4003,'Session expired')
        for (const old of this.peers()) if (old!==ws && old.deserializeAttachment()?.uid===uid)
          end(old,4001,'Signed in elsewhere')
        ws.serializeAttachment(identity)
        join(r,uid,save)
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
    const accepted=act(r,peer.uid,msg)
    if (advanced || accepted) await this.commit()
    if (advanced || (accepted && ['invite','accept','decline','leaveParty','equip','off','reset'].includes(msg.a))) this.broadcast()
    else this.send(ws)
  }
  // Keep the seat through the next resolution, even on disconnect.
  // An immediate reconnect inherits the pending action and same ranger ID.
  webSocketClose(ws:WebSocket,code:number) { try { ws.close(code) } catch {} }
  webSocketError(ws:WebSocket) { try { ws.close(1011,'Socket error') } catch {} }
  async alarm() {
    for (const ws of this.peers()) if (ws.deserializeAttachment().expires<=Date.now())
      end(ws,4003,'Session expired')
    const advanced=this.advance()
    await this.commit()
    if (advanced) this.broadcast()
    // External saves run outside turn resolution. Clear only the exact version
    // acknowledged, since another action can enter while fetch is in flight.
    const r=this.r
    const entries=Object.entries(r.pending).slice(0,24)
    await Promise.all(entries.map(async ([uid,p]:[string,any])=>{
      try {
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

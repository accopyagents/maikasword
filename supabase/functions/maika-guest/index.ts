import {createClient} from 'npm:@supabase/supabase-js@2'
const origin='https://maisword.aaronchencopy2.workers.dev'
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'apikey,content-type','Cache-Control':'no-store'}
Deno.serve(async req=>{
 if(req.headers.get('origin')!==origin)return new Response(null,{status:403})
 if(req.method==='OPTIONS')return new Response(null,{headers})
 if(req.method!=='POST'||req.headers.get('apikey')!=='sb_publishable_BL-z5Fyq05AVd8v81G3y_w_XS6yevVx')return new Response(null,{status:401,headers})
 const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
 const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown'
 const body=await req.json().catch(()=>({}))
 if(typeof body?.username==='string'){
  if(!/^[a-z][a-z0-9_]{2,15}$/i.test(body.username)||typeof body.password!=='string'||body.password.length>256)return new Response(null,{headers,status:400})
  const {data:email}=await admin.rpc('maisword_login_email',{chosen:body.username})
  const login=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
  const {data}=await login.auth.signInWithPassword({email:email||'unknown@invalid.invalid',password:body.password})
  if(!email||!data.session)return new Response(null,{headers,status:400})
  return Response.json(data.session,{headers})
 }
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+'-'+Math.floor(Date.now()/3600000)))
 const {data,error}=await admin.rpc('maika_guest_allowed',{ip_hash:Array.from(new Uint8Array(digest)).join('.')})
 if(error||!data)return new Response(null,{headers,status:error?503:429})
 const random=()=>crypto.randomUUID().replaceAll('-','')
 const username='ranger'+random().slice(0,12),password='M7!'+random().slice(0,22)
 const result=await admin.auth.admin.createUser({email:username+'@guest.maikasword.invalid',password,email_confirm:true,app_metadata:{guest:true}})
 if(result.error)return new Response(null,{headers,status:503})
 const login=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
 const signed=await login.auth.signInWithPassword({email:username+'@guest.maikasword.invalid',password})
 if(!signed.data.session){
  if(result.data.user)await admin.auth.admin.deleteUser(result.data.user.id)
  return new Response(null,{headers,status:503})
 }
 return Response.json(signed.data.session,{headers})
})
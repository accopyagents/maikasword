import {createClient} from 'npm:@supabase/supabase-js@2'
const origin='https://maikasword.aaronchencopy2.workers.dev'
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'apikey,content-type','Cache-Control':'no-store'}
Deno.serve(async req=>{
 if(req.headers.get('origin')!==origin)return new Response(null,{status:403})
 if(req.method==='OPTIONS')return new Response(null,{headers})
 if(req.method!=='POST'||req.headers.get('apikey')!=='sb_publishable_BL-z5Fyq05AVd8v81G3y_w_XS6yevVx')return new Response(null,{status:401,headers})
 const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
 const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown'
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+'-'+Math.floor(Date.now()/3600000)))
 const {data,error}=await admin.rpc('maika_guest_allowed',{ip_hash:Array.from(new Uint8Array(digest)).join('.')})
 if(error||!data)return new Response(null,{headers,status:error?503:429})
 const random=()=>crypto.randomUUID().replaceAll('-','')
 const username='ranger'+random().slice(0,12),password='M7!'+random().slice(0,22)
 const result=await admin.auth.admin.createUser({email:username+'@guest.maikasword.invalid',password,email_confirm:true,app_metadata:{guest:true}})
 if(result.error)return new Response(null,{headers,status:503})
 return Response.json({username,password},{headers})
})
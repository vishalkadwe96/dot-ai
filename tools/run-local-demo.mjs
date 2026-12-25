// Local development preview ONLY. Never expose this adapter publicly.
import fs from 'node:fs';
import http from 'node:http';
import crypto from 'node:crypto';
import app from '../worker/index.js';
const localSessions = new Map();
const envKeys=['GROQ_API_KEY','GROQ_VISION_MODEL','OPENAI_API_KEY','OPENAI_MODEL','DOT_AI_ENABLED','POLLINATIONS_API_KEY','CLOUDFLARE_ACCOUNT_ID','CLOUDFLARE_API_TOKEN','HF_API_KEY','TOGETHER_API_KEY','GEMINI_API_KEY','SUPABASE_URL','SUPABASE_ANON_KEY','SUPABASE_PUBLISHABLE_KEY','PROXY_SECRET','DAILY_LIMIT'];
function loadLocalEnv(){
  const env={};
  const envUrl=new URL('../.env',import.meta.url);
  try{
    const lines=fs.readFileSync(envUrl,'utf8').split(/\r?\n/);
    for(const line of lines){
      const trimmed=line.trim();
      if(!trimmed||trimmed.startsWith('#'))continue;
      const eq=trimmed.indexOf('=');
      if(eq<=0)continue;
      const name=trimmed.slice(0,eq).trim();
      if(!envKeys.includes(name))continue;
      let val=trimmed.slice(eq+1).trim();
      if((val.startsWith('"')&&val.endsWith('"'))||(val.startsWith("'")&&val.endsWith("'")))val=val.slice(1,-1);
      env[name]=val;
    }
  }catch{}
  for(const name of envKeys)if(process.env[name]!==undefined)env[name]=process.env[name];
  return env;
}
const localEnv=loadLocalEnv();
const portArg=process.argv.indexOf('--port');
const port=portArg>=0?Number(process.argv[portArg+1]):4173;
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Choose a port from 1024 to 65535');
const allowedHosts=new Set(['127.0.0.1:'+port,'localhost:'+port]);
const server=http.createServer(async(req,res)=>{
  const host=req.headers.host;
  if(!allowedHosts.has(host)){res.writeHead(403);res.end('Local preview only');return}
  if(req.url.startsWith('/auth/supabase-session')&&req.method==='POST'){
    try{
      const chunks=[];for await(const c of req)chunks.push(c);
      const {access_token}=JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');
      const supaUrl=(localEnv.SUPABASE_URL||'').trim().replace(/\/+$/,'');
      const supaKey=(localEnv.SUPABASE_ANON_KEY||localEnv.SUPABASE_PUBLISHABLE_KEY||'').trim();
      if(!access_token||!supaUrl||!supaKey){res.writeHead(400);res.end('Missing token or Supabase config');return}
      const userRes=await fetch(supaUrl+'/auth/v1/user',{headers:{Authorization:'Bearer '+access_token,apikey:supaKey}});
      if(!userRes.ok){res.writeHead(401);res.end('Invalid Supabase session');return}
      const u=await userRes.json();
      const sid=crypto.randomUUID();
      const fullName=u.user_metadata?.full_name||u.user_metadata?.name||u.email?.split('@')[0]||'Google User';
      localSessions.set(sid,{id:u.id,name:fullName,email:u.email||''});
      res.writeHead(200,{'content-type':'application/json','Set-Cookie':['dot_local_session='+sid+'; Path=/; HttpOnly; SameSite=Lax','dot_local_signed_out=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax']});
      res.end(JSON.stringify({ok:true,email:u.email}));
    }catch{res.writeHead(500);res.end('Session error')}
    return;
  }
  if(req.url.startsWith('/signout-with-chatgpt')){
    const sidMatch=(req.headers.cookie||'').match(/(?:^|;\s*)dot_local_session=([^;]+)/);
    if(sidMatch)localSessions.delete(sidMatch[1]);
    res.writeHead(303,{Location:'/login','Set-Cookie':['dot_local_signed_out=1; Path=/; HttpOnly; SameSite=Lax','dot_local_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax']});res.end();return;
  }
  if(req.url.startsWith('/signin-with-google')){
    const supaUrl=(localEnv.SUPABASE_URL||'').trim().replace(/\/+$/,'');
    if(supaUrl){
      const redirectTo='http://'+host+'/';
      const target=supaUrl+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(redirectTo);
      res.writeHead(302,{Location:target,'Set-Cookie':'dot_local_signed_out=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax'});
      res.end();
      return;
    }
    res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
    res.end('<!doctype html><html><body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;background:#f6f4fa;color:#231d32;margin:0"><div style="max-width:440px;background:#fff;padding:28px;border-radius:18px;box-shadow:0 12px 32px #0001;text-align:center"><h2 style="margin:0 0 10px">Google Sign-In Not Configured</h2><p style="color:#625975;line-height:1.5">Real Google OAuth / Supabase Auth credentials are not connected in this local preview yet. Add SUPABASE_URL in .env to enable Google login.</p><a href="/login" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#80008c;color:#fff;text-decoration:none;border-radius:10px;font-weight:600">Back to Login</a></div></body></html>');
    return;
  }
  if(req.url.startsWith('/signin-with-chatgpt')){
    res.writeHead(303,{Location:'/','Set-Cookie':'dot_local_signed_out=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax'});res.end();return;
  }
  try{
    const chunks=[];let size=0;
    for await(const chunk of req){size+=chunk.length;if(size>2_000_000){res.writeHead(413);res.end('Request too large');return}chunks.push(chunk)}
    const headers=new Headers();
    for(const [key,value] of Object.entries(req.headers)){
      if(key.toLowerCase().startsWith('oai-authenticated-')||key==='host'||key==='connection')continue;
      if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(', '):value);
    }
    const signedOut=/(?:^|;\s*)dot_local_signed_out=1(?:;|$)/.test(req.headers.cookie||'');
    const sidMatch=(req.headers.cookie||'').match(/(?:^|;\s*)dot_local_session=([^;]+)/);
    const supaUser=sidMatch?localSessions.get(sidMatch[1]):null;
    if(!signedOut){
      if(supaUser){
        headers.set('oai-authenticated-user-id',supaUser.id);
        headers.set('oai-authenticated-user-full-name',encodeURIComponent(supaUser.name));
        headers.set('oai-authenticated-user-full-name-encoding','percent-encoded-utf-8');
        headers.set('oai-authenticated-user-email',supaUser.email);
      }else{
        // Synthetic identity is generated locally, separate from all production users.
        headers.set('oai-authenticated-user-id','dot-ai-local-preview-only');
        headers.set('oai-authenticated-user-full-name','Local Demo');
        headers.set('oai-authenticated-user-email','local-demo@example.test');
      }
    }
    const options={method:req.method,headers};
    if(!['GET','HEAD'].includes(req.method))options.body=Buffer.concat(chunks);
    const result=await app.fetch(new Request(new URL(req.url,'http://'+host),options),localEnv);
    res.writeHead(result.status,Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  }catch(error){console.error(error.message);if(!res.headersSent)res.writeHead(500);res.end('Local preview error')}
});
server.listen(port,'127.0.0.1',()=>console.log('Dot AI local demo: http://127.0.0.1:'+port+'/'));

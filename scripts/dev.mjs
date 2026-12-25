import fs from 'node:fs';
import http from 'node:http';
import app from '../worker/index.js';
const envKeys=['GROQ_API_KEY','GROQ_VISION_MODEL','OPENAI_API_KEY','OPENAI_MODEL','DOT_AI_ENABLED','POLLINATIONS_API_KEY','CLOUDFLARE_ACCOUNT_ID','CLOUDFLARE_API_TOKEN','HF_API_KEY','TOGETHER_API_KEY','GEMINI_API_KEY','PROXY_SECRET','DAILY_LIMIT'];
function loadLocalEnv(){
  const env={};
  try{
    for(const line of fs.readFileSync(new URL('../.env',import.meta.url),'utf8').split(/\r?\n/)){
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
const port=Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:process.env.PORT||4173);
const allowedHosts=new Set(['127.0.0.1:'+port,'localhost:'+port]);
http.createServer(async(req,res)=>{
  const host=allowedHosts.has(req.headers.host)?req.headers.host:'localhost:'+port;
  try{
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const headers=new Headers();
    for(const [k,v] of Object.entries(req.headers)){if(k==='connection'||v===undefined)continue;headers.set(k,Array.isArray(v)?v.join(', '):v)}
    const options={method:req.method,headers};
    if(!['GET','HEAD'].includes(req.method))options.body=Buffer.concat(chunks);
    const out=await app.fetch(new Request('http://'+host+req.url,options),localEnv);
    res.writeHead(out.status,Object.fromEntries(out.headers));
    res.end(Buffer.from(await out.arrayBuffer()));
  }catch{if(!res.headersSent)res.writeHead(500);res.end('Server error')}
}).listen(port,'127.0.0.1',()=>console.log('Dot AI preview on '+port));

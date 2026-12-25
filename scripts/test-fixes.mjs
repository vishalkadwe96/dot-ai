import assert from 'node:assert/strict';
import fs from 'node:fs';
import app from '../worker/index.js';
const intent=new Function(fs.readFileSync('src/chat-image-intent.js','utf8')+';return imagePromptFromMessage')();
assert.equal(intent('draw a conclusion from this data'),null);
assert.equal(intent('make me a picture of a dog'),'a dog');
assert.equal(intent('ek sher ki image bana'),'sher');
for(const message of ['what is the capital of India','tell me a joke','what is python']){
 const r=await app.fetch(new Request('https://dot.test/api/chat',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'fix'},body:JSON.stringify({message})}),{});
 assert.match((await r.json()).reply,/don't know/);
}
let fail=true;globalThis.fetch=async()=>fail?new Response('x',{status:500}):new Response(new Uint8Array([255,216,255,0]),{headers:{'content-type':'image/jpeg'}});
const image=user=>app.fetch(new Request('https://dot.test/api/image',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':user},body:JSON.stringify({prompt:'cat',shape:'square'})}),{});
assert.equal((await image('a')).status,502);fail=false;
assert.equal((await image('a')).status,200);
assert.equal((await image('a')).status,429);
assert.equal((await image('b')).status,200);
console.log('PASS: unknown questions, image intents, per-user cooldown, no cooldown after failure.');
const chat=(message,env={})=>app.fetch(new Request('https://dot.test/api/chat',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'h'},body:JSON.stringify({message,language:'en-IN'})}),env);
assert.match((await (await chat('machine learning kya hai')).json()).reply,/seekhta/);
assert.equal((await chat('hi',{PROXY_SECRET:'s'})).status,401);
console.log('PASS: Hinglish replies and proxy secret.');

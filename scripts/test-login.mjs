import assert from 'node:assert/strict';
import app from '../worker/index.js';
const req=(path,identity,body)=>app.fetch(new Request('https://dot.test'+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(identity?{'oai-authenticated-user-id':identity}:{})},...(body?{body:JSON.stringify(body)}:{})}));
const guest=await req('/');assert.equal(guest.status,302);assert.equal(guest.headers.get('location'),'/login');
const login=await req('/login');const loginHtml=await login.text();assert.equal(login.status,200);assert(loginHtml.includes('/signin-with-chatgpt?return_to=%2F'));assert(!loginHtml.includes('type="password"'));
const alice=await req('/','alice'), bob=await req('/','bob');assert.equal(alice.status,200);const a=await alice.text(),b=await bob.text();const tag=x=>x.match(/data-account="([a-f0-9]{64})"/)?.[1];assert(tag(a));assert(tag(b));assert.notEqual(tag(a),tag(b));assert(a.includes('/signout-with-chatgpt?return_to=%2Flogin'));new Function(a.match(/<script>([\s\S]+?)<\/script>/)[1]);assert.equal((await req('/login','alice')).headers.get('location'),'/');
assert.equal((await req('/api/chat',null,{message:'hello'})).status,401);assert.equal((await req('/api/health')).status,401);const chat=await req('/api/chat','alice',{message:'Explain machine learning'});assert.equal(chat.status,200);assert((await chat.json()).reply.includes('Machine learning'));
console.log('PASS: anonymous redirect, real sign-in/out links, separate account hashes, authenticated demo chat, unauthenticated API blocked.');

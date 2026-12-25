import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import app from '../worker/index.js';
const ctx={setTimeout,clearTimeout};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('src/live-voice.js','utf8')+'\n'+fs.readFileSync('src/voice-presets.js','utf8')+'\nthis.presets=voicePresets',ctx)
assert.deepEqual(Object.values(ctx.presets).map(x=>x.label),['Alex','Ethan','Olivia','Emma']);
const voices=[{name:'Microsoft David',lang:'en-US',localService:true},{name:'Microsoft Mark',lang:'en-US',localService:true},{name:'Microsoft Zira',lang:'en-US',localService:true},{name:'Microsoft Aria',lang:'en-US',localService:true}];
assert.equal(ctx.selectPresetVoice(voices,'en-US','danish').name,'Microsoft David');
assert.equal(ctx.selectPresetVoice(voices,'en-US','second').name,'Microsoft Mark');
assert.equal(ctx.selectPresetVoice(voices,'en-US','third').name,'Microsoft Zira');
assert.equal(ctx.selectPresetVoice(voices,'en-US','fourth').name,'Microsoft Aria');
const settle=()=>new Promise(r=>setTimeout(r,15));
let heard=0,sent=0,spoken=0,listenCancel=0;const states=[];
const session=ctx.createVoiceSession({
 recognize:()=>{heard++;return heard===1?{promise:Promise.resolve('Explain machine learning'),cancel:()=>listenCancel++}:{promise:new Promise(()=>{}),cancel:()=>listenCancel++}},
 ask:async text=>{assert.equal(text,'Explain machine learning');sent++;return {reply:'A demo answer.'}},
 speak:text=>{assert.equal(text,'A demo answer.');spoken++;return {promise:Promise.resolve(),cancel:()=>{}}},
 update:(state)=>states.push(state), visible:()=>true
});
session.start();await new Promise(r=>setTimeout(r,380));assert.equal(heard,2);assert.equal(sent,1);assert.equal(spoken,1);assert.deepEqual(states.slice(0,4),['Listening','Thinking','Speaking','Listening']);session.pause();assert.equal(listenCancel,1);assert.equal(session.isRunning(),false);
let lateReply=false,resolveAsk;
const late=ctx.createVoiceSession({
 recognize:()=>({promise:Promise.resolve('hello'),cancel:()=>{}}),
 ask:()=>new Promise(r=>{resolveAsk=r}),
 speak:()=>{lateReply=true;return {promise:Promise.resolve(),cancel:()=>{}}},
 update:()=>{},visible:()=>true
});
late.start();await settle();late.stop();resolveAsk({reply:'Late response'});await settle();assert.equal(lateReply,false);
let emptyState;
const empty=ctx.createVoiceSession({recognize:()=>({promise:Promise.resolve(''),cancel:()=>{}}),ask:()=>{throw Error('should never send')},speak:()=>{throw Error('should never speak')},update:s=>emptyState=s,visible:()=>true});
empty.start();await settle();assert.equal(emptyState,'Paused');
const html=await(await app.fetch(new Request('https://dot.test/',{headers:{'oai-authenticated-user-id':'demo'}}))).text();
assert.match(html,/id="liveVoiceModal"/);assert.match(html,/id="voicePreset"/);assert.match(html,/return pending\.role==='error'/);
new Function(html.match(/<script>([\s\S]+?)<\/script>/)[1]);
console.log('PASS: four voice profiles, voice selection, hands-free turns, pause/stop, late response cancellation, and silence handling.');

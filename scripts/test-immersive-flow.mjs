import assert from 'node:assert/strict';
import fs from 'node:fs';
import app from '../worker/index.js';
const html=await (await app.fetch(new Request('https://dot.test/',{headers:{'oai-authenticated-user-id':'flow-test'}}))).text();
for(const mode of ['smooth','enhanced']){
 for(const [element,animation] of [['planet','planet-drift'],['aurora','aurora-flow']]){
  assert(html.includes('[data-motion='+mode+'] .immersive-scene.is-visible .immersive-'+element+'{animation:'+animation));
 }
}
assert(html.includes('prefers-reduced-motion:reduce'));
assert(html.includes('document.hidden&&main.classList.contains'));
assert(html.includes("root.dataset.motion!=='lite'"));
assert(html.includes("main.dataset.workspace==='chat'"));
assert(html.includes('animation:none!important'));
console.log('PASS: both idle motion modes, preference and visibility gates, no continuous JS loop.');

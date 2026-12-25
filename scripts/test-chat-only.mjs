import assert from 'node:assert/strict';
import app from '../worker/index.js';
const html=await(await app.fetch(new Request('https://dot.test/',{headers:{'oai-authenticated-user-id':'test-user'}}))).text();
for(const label of ['id="aiToolsRail"','id="aiToolsSide"','id="aiToolsModal"','id="studioOpen"','Document Q&A','Smart Summarizer','Action Item Extractor','function documentQA'])assert(!html.includes(label),label+' still present');
for(const id of ['profileTop','motionChip','orbVoice','form','send','voice'])assert(html.includes('id="'+id+'"'));
const script=html.match(/<script>([\s\S]+?)<\/script>/)[1];new Function(script);
const missing=[...new Set([...script.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1]).filter(id=>!html.includes('id="'+id+'"')))];assert.deepEqual(missing,[]);
console.log('PASS: AI Studio UI and analysis bundle removed; chat controls, profile and motion retained.');

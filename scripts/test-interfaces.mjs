import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import app from '../worker/index.js';
const html=await (await app.fetch(new Request('https://dot.test/',{headers:{'oai-authenticated-user-id':'theme-test'}}))).text();
for(const label of ['Pink Glass','Dark Nebula','Blue Sky'])assert(html.includes(label));
const source=fs.readFileSync('src/interfaces.js','utf8');
function boot(store=new Map(),account='one'){
  const root={dataset:{theme:'light'}};
  const elements=new Map();
  function element(id){
    if(!elements.has(id))elements.set(id,{textContent:'',value:'preserved draft',attributes:{},click(){this.onclick?.()},focus(){this.focused=true},classList:{state:false,contains(){return this.state},toggle(c,v){this.state=v}},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,fn){this[k]=fn}});
    return elements.get(id);
  }
  const choices=['pink','nebula','sky'].map(name=>Object.assign(element(name),{dataset:{interfaceChoice:name}}));
  let lastTool='none',calls=0;
  vm.runInNewContext(source,{document:{documentElement:root,querySelectorAll:()=>choices},$:element,key:account,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},hideMenu(){},positionProfile(){},newChat(){calls++},showToolWorkspace(name){lastTool=name}});
  return {root,element,choices,store,getLastTool:()=>lastTool,getCalls:()=>calls};
}
let a=boot();assert.equal(a.root.dataset.interface,'pink');assert.equal(a.root.dataset.theme,'light');
a.choices[1].click();assert.equal(a.root.dataset.interface,'nebula');assert.equal(a.root.dataset.theme,'dark');assert.equal(a.choices[1].attributes['aria-pressed'],'true');
a.element('input').value='pending';a.choices[2].click();assert.equal(a.root.dataset.theme,'light');assert.equal(a.element('input').value,'pending');assert.equal(a.element('app').classList.state,true);
let b=boot(a.store);assert.equal(b.root.dataset.interface,'sky');assert.equal(b.root.dataset.theme,'light');assert.equal(boot(a.store,'other').root.dataset.interface,'pink');
b.choices[0].click();b.element('profileTheme').click();assert.equal(b.root.dataset.theme,'dark');b.choices[2].click();b.choices[0].click();assert.equal(b.root.dataset.theme,'dark');b.element('composerChat').click();assert.equal(b.getLastTool(),'chat');b.element('interfaceNew').click();assert.equal(b.getCalls(),1);
console.log('PASS: interface selection, account-scoped persistence, independent Pink appearance, draft preservation and shared controls.');

import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const fakeEls=new Map();
const element=id=>{if(!fakeEls.has(id))fakeEls.set(id,{value:'',classList:{toggle(){},add(){},remove(){}},addEventListener(){}});return fakeEls.get(id)};
const originalChats=[{id:'chat-one',messages:[{imageId:'account-a:100:image-1',imagePrompt:'Original chat artwork'}]}];
const ctx=vm.createContext({
 document:{documentElement:{dataset:{account:'account-a'}}},
 window:{addEventListener(){}},
 URL,Blob,Intl,Date,Map,Set,
 $:element,
 chats:originalChats,active:'chat-one',
 visibleAttachment:()=>false,imagePromptFromMessage:()=>null,
 imageCooldown:0,imageBusy:false
});
vm.runInContext(fs.readFileSync('src/chat-image-ui.js','utf8')+'\n'+fs.readFileSync('src/gallery-ui.js','utf8'),ctx);
const blob=new Blob([Uint8Array.from([0xff,0xd8,0xff])],{type:'image/jpeg'});
ctx.blob=blob;
await vm.runInContext("saveChatImage('account-a:100:image-1',blob)",ctx);
await vm.runInContext("storeGeneratedImage('account-a:200:image-2',blob,{prompt:'Pink glass sphere',source:'studio',shape:'portrait'})",ctx);
await vm.runInContext("storeGeneratedImage('account-b:300:secret',blob,{prompt:'Not this account',source:'studio'})",ctx);
const items=await vm.runInContext("listGeneratedImages()",ctx);
assert.equal(items.length,2);
assert(items.some(item=>item.source==='chat'&&item.prompt==='Original chat artwork'));
assert(items.some(item=>item.source==='studio'&&item.shape==='portrait'&&item.prompt==='Pink glass sphere'));
assert(!items.some(item=>item.account==='account-b'));
ctx.items=items;
assert.equal(vm.runInContext("galleryMatches(items.find(x=>x.source==='studio'),'pink sphere','studio')",ctx),true);
assert.equal(vm.runInContext("galleryMatches(items.find(x=>x.source==='studio'),'pink','chat')",ctx),false);
assert.match(vm.runInContext("galleryFilename(items.find(x=>x.source==='studio'))",ctx),/^dot-ai-pink-glass-sphere-\d+\.jpg$/);
assert.equal(await vm.runInContext("removeGeneratedImages(['account-a:100:image-1'])",ctx),true);
assert.equal((await vm.runInContext("listGeneratedImages()",ctx)).length,1);
for(let i=0;i<15;i++){
 ctx.id='account-a:'+String(1000+i)+':x';
 await vm.runInContext("storeGeneratedImage(id,blob,{prompt:'Artwork',source:'studio'})",ctx);
}
assert.equal((await vm.runInContext("listGeneratedImages()",ctx)).length,12);
assert.equal(vm.runInContext('imageUrls.size',ctx),12);
console.log('Gallery tests passed: account isolation, both sources, search, metadata, download filenames, deletion, bounded cache.');

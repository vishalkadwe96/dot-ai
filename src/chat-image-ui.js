// Image bytes stay on-device in a bounded IndexedDB cache, separate from text history.
const chatImageAccount=document.documentElement.dataset.account;
const imageUrls=new Map();
// In-memory backup covers browsers that deny IndexedDB. Both caches are bounded.
const imageRecords=new Map();
const IMAGE_HISTORY_LIMIT=12;
let chatImageBusy=false;
let imageDbPromise=null;
function openImageDb(){
 if(!('indexedDB'in window))return Promise.resolve(null);
 if(!imageDbPromise)imageDbPromise=new Promise(resolve=>{
  try{const req=indexedDB.open('dot-ai-generated-images-v1',1);
   req.onupgradeneeded=()=>{const store=req.result.createObjectStore('images',{keyPath:'id'});store.createIndex('account','account')};
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve(null);req.onblocked=()=>resolve(null);
  }catch{resolve(null)}
 });
 return imageDbPromise;
}
function imageUrl(id,blob){
 if(imageUrls.has(id))return imageUrls.get(id).url;
 const url=URL.createObjectURL(blob);
 imageUrls.set(id,{url,type:blob.type});
 // Bounded memory; IndexedDB is the durable browser-local source.
 while(imageUrls.size>IMAGE_HISTORY_LIMIT){const k=imageUrls.keys().next().value;URL.revokeObjectURL(imageUrls.get(k).url);imageUrls.delete(k)}
 return url;
}
function validImageRecord(id,blob){
 return typeof id==='string'&&id.startsWith(chatImageAccount+':')&&blob instanceof Blob&&blob.size>0&&['image/jpeg','image/png','image/webp'].includes(blob.type);
}
function rememberImageRecord(record){
 imageRecords.set(record.id,record);
 while(imageRecords.size>IMAGE_HISTORY_LIMIT)imageRecords.delete(imageRecords.keys().next().value);
}
function imageRecordDate(record){
 const time=Number(record.createdAt)||Number(String(record.id).slice(chatImageAccount.length+1).split(':')[0]);
 return Number.isFinite(time)&&time>0?time:0;
}
function imageRecordMetadata(record){
 const message=chats.flatMap(chat=>chat.messages||[]).find(msg=>msg.imageId===record.id);
 return {id:record.id,account:chatImageAccount,blob:record.blob,prompt:String(record.prompt||message?.imagePrompt||'').slice(0,600),source:record.source==='studio'?'studio':'chat',shape:['square','portrait','landscape'].includes(record.shape)?record.shape:'square',createdAt:imageRecordDate(record)};
}
async function storeGeneratedImage(id,blob,{prompt='',source='chat',shape='square'}={}){
 if(!validImageRecord(id,blob))return false;
 const record=imageRecordMetadata({id,blob,prompt,source,shape,createdAt:Date.now()});
 imageUrl(id,blob);rememberImageRecord(record);
 const db=await openImageDb();if(!db)return false;
 return new Promise(resolve=>{try{
  const tx=db.transaction('images','readwrite'),store=tx.objectStore('images');
  tx.oncomplete=()=>resolve(true);tx.onerror=()=>resolve(false);tx.onabort=()=>resolve(false);
  store.put(record);
  const list=store.index('account').getAllKeys(chatImageAccount);
  list.onsuccess=()=>{const keys=list.result.sort();for(const staleId of keys.slice(0,Math.max(0,keys.length-IMAGE_HISTORY_LIMIT))){
    store.delete(staleId);imageRecords.delete(staleId);
    if(imageUrls.has(staleId)){URL.revokeObjectURL(imageUrls.get(staleId).url);imageUrls.delete(staleId)}
  }};
 }catch{resolve(false)}});
}
async function saveChatImage(id,blob){
 const message=chats.flatMap(chat=>chat.messages||[]).find(msg=>msg.imageId===id);
 if(!message)return false;
 return storeGeneratedImage(id,blob,{prompt:message.imagePrompt,source:'chat',shape:'square'});
}
async function listGeneratedImages(){
 const db=await openImageDb();
 const records=db?await new Promise(resolve=>{try{
  const req=db.transaction('images','readonly').objectStore('images').index('account').getAll(chatImageAccount);
  req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>resolve([]);
 }catch{resolve([])}}):[];
 const unique=new Map();
 for(const record of [...records,...imageRecords.values()]){
  if(record?.account===chatImageAccount&&validImageRecord(record.id,record.blob))unique.set(record.id,imageRecordMetadata(record));
 }
 return [...unique.values()].sort((a,b)=>b.createdAt-a.createdAt||b.id.localeCompare(a.id)).slice(0,IMAGE_HISTORY_LIMIT);
}
async function removeGeneratedImages(ids){
 const validIds=[...new Set(ids)].filter(id=>typeof id==='string'&&id.startsWith(chatImageAccount+':'));
 if(!validIds.length)return true;
 const db=await openImageDb();
 if(db){
  const deleted=await new Promise(resolve=>{try{const tx=db.transaction('images','readwrite'),store=tx.objectStore('images');
   tx.oncomplete=()=>resolve(true);tx.onerror=()=>resolve(false);tx.onabort=()=>resolve(false);
   validIds.forEach(id=>store.delete(id));
  }catch{resolve(false)}});
  if(!deleted)return false;
 }
 for(const id of validIds){imageRecords.delete(id);if(imageUrls.has(id)){URL.revokeObjectURL(imageUrls.get(id).url);imageUrls.delete(id)}}
 return true;
}
async function loadChatImage(id){
 if(typeof id!=='string'||!id.startsWith(chatImageAccount+':'))return null;
 if(imageUrls.has(id))return imageUrls.get(id);
 if(imageRecords.has(id)){const blob=imageRecords.get(id).blob;return {url:imageUrl(id,blob),type:blob.type}}
 const db=await openImageDb();if(!db)return null;
 return new Promise(resolve=>{try{const req=db.transaction('images','readonly').objectStore('images').get(id);
  req.onsuccess=()=>{const item=req.result;if(item?.account===chatImageAccount&&item.blob instanceof Blob){const url=imageUrl(id,item.blob);resolve({url,type:item.blob.type})}else resolve(null)};
  req.onerror=()=>resolve(null)
 }catch{resolve(null)}});
}
async function deleteChatImages(chat){
 const ids=(chat?.messages||[]).map(m=>m.imageId);
 await removeGeneratedImages(ids);
}
function lastChatImagePrompt(chat){
 return [...(chat?.messages||[])].reverse().find(m=>m.imagePrompt&&m.role==='assistant'&&!m.pending&&m.imageId)?.imagePrompt||'';
}
function pendingImagePrompt(q){return imagePromptFromMessage(q,lastChatImagePrompt(chats.find(c=>c.id===active)))}
function refreshImageIntent(){
 const draft=$('input').value;
 const route=Boolean(pendingImagePrompt(draft))&&!visibleAttachment();
 const wait=Math.max(0,Math.ceil((imageCooldown-Date.now())/1000));
 $('send').textContent=route?(imageBusy||chatImageBusy?'Generating…':wait?'Wait '+wait+'s':'Create image'):'Send ↑';
 $('send').disabled=route?(imageBusy||chatImageBusy||wait>0):!draft.trim()&&!visibleAttachment();
 $('imageIntentNotice').textContent=wait?'Free image generation cooldown: '+wait+' seconds. Your prompt stays ready.':'Image request · Prompt will be sent to the free Pollinations image provider.';
 $('imageIntentNotice').classList.toggle('hidden',!route);
}
async function generateChatImage(q,prompt){
 if(imageBusy||chatImageBusy||Date.now()<imageCooldown){refreshImageIntent();return {error:'Wait for the current image or cooldown.'}}
 const chatExisting=chats.find(x=>x.id===active);
 if(chatExisting?.messages.some(m=>m.pending))return {error:'Wait for the current reply.'};
 let c=chatExisting;
 if(!c){c={id:crypto.randomUUID(),title:q.slice(0,38),messages:[]};active=c.id;chats.unshift(c)}
 const now=Date.now(),shownAt=performance.now();let started=false,succeeded=false;
 const pending={role:'assistant',text:'Generating your image with Sana…',pending:true,imageContext:true,imagePrompt:prompt};
 c.messages.push({role:'user',text:q,imageContext:true},pending);
 $('input').value='';adjust();render();hideMenu();$('input').focus();
 try{
   if(imageBusy||chatImageBusy||now<imageCooldown){const wait=Math.max(1,Math.ceil((imageCooldown-now)/1000));throw Error((imageBusy||chatImageBusy)?'Another image is generating. Please wait.':'Free image generation has a cooldown. Try again in '+wait+' seconds.')}
   chatImageBusy=true;started=true;updateImageButton();
   const r=await fetch('/api/image',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt,shape:'square'})});
   if(!r.ok){if(r.status===429)setImageCooldown(Math.min(Number(r.headers.get('retry-after'))||45,900));const data=await r.json().catch(()=>({}));throw Error(data.error||'Image generation failed.')}
   const headerType=r.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
   const rawBlob=await r.blob();
   const imageType=(rawBlob.type||headerType||'').split(';')[0].trim().toLowerCase();
   const blob=rawBlob.type?rawBlob:new Blob([rawBlob],{type:imageType});
   if(!['image/jpeg','image/png','image/webp'].includes(imageType)||!blob.size)throw Error('No valid image was returned.');
   succeeded=true;
   pending.imageId=chatImageAccount+':'+Date.now()+':'+crypto.randomUUID();
   pending.text='Image generated with Sana. Download it to keep a copy.';
   pending.model='sana';
   await saveChatImage(pending.imageId,blob);
 }catch(e){pending.role='error';pending.text=e.message||'Image generation unavailable.'}
 finally{
   await finishPendingPresentation(shownAt);
   delete pending.pending;
   if(started){chatImageBusy=false;if(succeeded&&Date.now()>=imageCooldown)setImageCooldown(45);else updateImageButton()}
   save();if(active===c.id)render();else renderHistory();
 }
 return pending.role==='error'?{error:pending.text,chatId:c.id}:{reply:pending.text,chatId:c.id};
}
function renderChatImage(msg,bubble){
 if(!msg.imageId)return;
 const area=document.createElement('div');area.className='chat-image-block';
 const image=document.createElement('img');image.alt=msg.imagePrompt||'Generated AI image';image.loading='lazy';image.className='chat-generated-image hidden';
 const zoom=document.createElement('button');zoom.type='button';zoom.className='image-preview-zoom hidden';zoom.setAttribute('aria-label','Open image preview: '+image.alt);zoom.append(image);
 const status=document.createElement('p');status.className='chat-image-status';status.textContent='Loading saved image…';
 const actions=document.createElement('div');actions.className='chat-image-actions';
 const download=document.createElement('a');download.className='chat-image-download hidden';download.textContent='Download image';
 const again=document.createElement('button');again.type='button';again.className='chat-image-again';again.textContent='Generate another';
 again.onclick=()=>{$('input').value='Generate another image of '+String(msg.imagePrompt||'the previous subject').slice(0,500)+', alternative composition';adjust();$('input').focus()};
 actions.append(download,again);area.append(zoom,status,actions);bubble.append(area);
 loadChatImage(msg.imageId).then(item=>{if(!item){status.textContent='Image not stored in this browser. Generate another to recreate it.';return}image.onload=()=>{if(bubble.isConnected&&bubble.closest('.message')=== $('messages').lastElementChild)requestAnimationFrame(()=>$('feed').scrollTo({top:$('feed').scrollHeight,behavior:'instant'}))};image.src=item.url;image.classList.remove('hidden');zoom.classList.remove('hidden');zoom.onclick=()=>showImagePreview(item.url,image.alt,download.download);status.classList.add('hidden');download.href=item.url;download.download='dot-ai-image.'+(item.type==='image/jpeg'?'jpg':item.type.split('/')[1]);download.classList.remove('hidden')});
}
window.addEventListener('pagehide',()=>{for(const entry of imageUrls.values())URL.revokeObjectURL(entry.url);imageUrls.clear();imageRecords.clear()});
window.dotChatImageReady=true;refreshImageIntent();

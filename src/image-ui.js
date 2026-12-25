let generatedImageUrl=null,imageBusy=false,imageController=null,imageRun=0,imageCooldown=0,imageTimer=null;
try{imageCooldown=Math.min(Number(localStorage.getItem(key+':imageCooldown'))||0,Date.now()+900000)}catch{}
function imageStatus(text){$('imageStatus').textContent=text}
function updateImageButton(){
 const wait=Math.max(0,Math.ceil((imageCooldown-Date.now())/1000));
 const busy=imageBusy||(window.dotChatImageReady&&chatImageBusy);
 $('generateImage').disabled=busy||wait>0||!$('imagePrompt').value.trim();
 $('generateImage').textContent=busy?'Generating…':wait?'Try again in '+wait+'s':'Generate image';
 if(window.dotChatImageReady)refreshImageIntent();
}
function setImageCooldown(seconds){
 imageCooldown=Date.now()+Math.max(0,seconds)*1000;
 try{localStorage.setItem(key+':imageCooldown',String(imageCooldown))}catch{}
 clearInterval(imageTimer);updateImageButton();
 if(seconds>0)imageTimer=setInterval(()=>{updateImageButton();if(Date.now()>=imageCooldown)clearInterval(imageTimer)},1000);
}
function openImageStudio(){ showToolWorkspace('images');updateImageButton();$('imagePrompt').focus() }
$('imageStudioOpen').onclick=openImageStudio;
$('imageStudioClose').onclick=()=>$('imageStudio').close();
$('imagePrompt').oninput=updateImageButton;
document.querySelectorAll('[data-image-prompt]').forEach(button=>button.onclick=()=>{$('imagePrompt').value=button.dataset.imagePrompt;updateImageButton();$('imagePrompt').focus()});
$('imageStudio').addEventListener('close',()=>{if(imageBusy){imageRun++;imageController?.abort();imageBusy=false;imageStatus('Generation stopped. No new image saved.');setImageCooldown(45)}});
const imageModelSelect=document.createElement('select');
imageModelSelect.id='imageModel';
imageModelSelect.setAttribute('aria-label','Image model');
for(const [val,label] of [['','Default (Sana)'],['flux','Flux (Best)'],['flux-realism','Flux Realism'],['flux-anime','Flux Anime'],['flux-3d','Flux 3D'],['turbo','Turbo (Fast)']]){
 const opt=document.createElement('option');opt.value=val;opt.textContent=label;imageModelSelect.append(opt);
}
const imageModelWrap=document.createElement('label');imageModelWrap.htmlFor='imageModel';imageModelWrap.textContent='Model ';imageModelWrap.append(imageModelSelect);
const imageControlsEl=document.querySelector('#imageForm .image-controls');
if(imageControlsEl)imageControlsEl.insertBefore(imageModelWrap,imageControlsEl.firstChild);
$('imageForm').onsubmit=async e=>{
 e.preventDefault();
 const prompt=$('imagePrompt').value.trim(),shape=$('imageShape').value,model=imageModelSelect.value;
 if(!prompt||imageBusy||(window.dotChatImageReady&&chatImageBusy)||Date.now()<imageCooldown)return;
 const run=++imageRun;let succeeded=false;imageBusy=true;imageController=new AbortController();updateImageButton();imageStatus('Creating your image using the free Sana model. This may take up to a minute.');
 $('imageStudio').dataset.generating='true';
 try{
   const response=await fetch('/api/image',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt,shape,...(model?{model}:{})}),signal:imageController.signal});
   if(run!==imageRun)return;
   if(!response.ok){
     if(response.status===429)setImageCooldown(Math.min(Number(response.headers.get('retry-after'))||45,900));
     const error=await response.json().catch(()=>({}));throw Error(error.error||'Image generation failed.');
   }
   const type=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
   if(!['image/jpeg','image/png','image/webp'].includes(type))throw Error('No image was returned.');
   const blob=await response.blob();
   if(!blob.size||run!==imageRun)return;
   succeeded=true;
   if(generatedImageUrl)URL.revokeObjectURL(generatedImageUrl);
   generatedImageUrl=URL.createObjectURL(blob);
   $('imageResult').src=generatedImageUrl;$('imageResult').alt=prompt;
   $('imageResult').classList.remove('hidden');$('imageStudioPreview').classList.remove('hidden');$('imagePlaceholder').classList.add('hidden');
   $('downloadImage').href=generatedImageUrl;$('downloadImage').download='dot-ai-image.'+(type==='image/jpeg'?'jpg':type.split('/')[1]);
   $('downloadImage').classList.remove('hidden');imageStatus('Image generated. Download it to keep a copy.');
   if(window.dotChatImageReady){
     const id=chatImageAccount+':'+Date.now()+':'+crypto.randomUUID();
     const stored=await storeGeneratedImage(id,blob,{prompt,source:'studio',shape});
     if(run===imageRun)imageStatus(stored?'Image added to your local gallery. Download to keep a permanent copy.':'Image generated. Available temporarily; download to keep a copy.');
   }
 }catch(error){if(run===imageRun&&error.name!=='AbortError')imageStatus(error.message||'Image generation unavailable.')}
 finally{if(run===imageRun){imageBusy=false;$('imageStudio').dataset.generating='false';if(succeeded&&Date.now()>=imageCooldown)setImageCooldown(45);else updateImageButton()}}
};
window.addEventListener('pagehide',()=>{imageController?.abort();if(generatedImageUrl)URL.revokeObjectURL(generatedImageUrl);clearInterval(imageTimer)});
updateImageButton();
if(imageCooldown>Date.now())setImageCooldown(Math.ceil((imageCooldown-Date.now())/1000));

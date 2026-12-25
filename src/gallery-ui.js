// Account-scoped gallery — image blobs never leave this browser.
let galleryRecords=[],galleryUrls=new Map(),galleryLoadVersion=0,gallerySelection=null,galleryReturnFocus=null;
function galleryDate(time){
 if(!time)return 'Unknown date';
 try{return new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(new Date(time))}catch{return 'Unknown date'}
}
function galleryFilename(record){
 const title=record.prompt.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,45)||'image';
 const extension=record.blob.type==='image/jpeg'?'jpg':record.blob.type.split('/')[1];
 return 'dot-ai-'+title+'-'+(record.createdAt||'saved')+'.'+extension;
}
function galleryImageUrl(record){
 if(!galleryUrls.has(record.id))galleryUrls.set(record.id,URL.createObjectURL(record.blob));
 return galleryUrls.get(record.id);
}
function releaseGalleryUrls(){for(const url of galleryUrls.values())URL.revokeObjectURL(url);galleryUrls.clear()}
function galleryText(tag,text,className){
 const element=document.createElement(tag);if(className)element.className=className;element.textContent=text;return element;
}
function galleryDownloadLink(record){
 const link=galleryText('a','Download','gallery-action');link.href=galleryImageUrl(record);link.download=galleryFilename(record);
 link.setAttribute('aria-label','Download '+(record.prompt||'generated image'));return link;
}
function galleryPicture(record){
 const image=document.createElement('img');image.loading='lazy';image.decoding='async';image.alt=record.prompt||'Generated AI image';image.src=galleryImageUrl(record);return image;
}
function galleryMatches(record,query,source){
 if(source!=='all'&&record.source!==source)return false;
 const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const haystack=(record.prompt+' '+record.source+' '+galleryDate(record.createdAt)).toLowerCase();
 return words.every(word=>haystack.includes(word));
}
function renderImageGallery(){
 const grid=$('galleryGrid'),preview=$('galleryPreview'),status=$('galleryStatus');
 grid.replaceChildren();preview.replaceChildren();gallerySelection=null;preview.classList.add('hidden');grid.classList.remove('hidden');
 const query=$('gallerySearch').value,source=$('galleryFilter').value;
 const records=galleryRecords.filter(record=>galleryMatches(record,query,source));
 status.textContent=records.length===galleryRecords.length?records.length+' saved image'+(records.length===1?'':'s'):records.length+' of '+galleryRecords.length+' images';
 if(!records.length){const empty=galleryText('div',galleryRecords.length?'No saved images match your search.':'Your generated images will appear here. Create one in chat or Image Studio.','gallery-empty');grid.append(empty);return}
 for(const record of records){
  const card=document.createElement('article');card.className='gallery-card';
  const view=document.createElement('button');view.type='button';view.className='gallery-picture';view.title='View image';view.setAttribute('aria-label','View '+(record.prompt||'generated image'));
  view.append(galleryPicture(record));view.onclick=()=>{galleryReturnFocus=view;showGalleryImage(record.id)};
  const meta=document.createElement('div');meta.className='gallery-meta';
  const title=galleryText('strong',record.prompt||'Generated image');title.title=record.prompt||'Generated image';
  const detail=galleryText('small',(record.source==='studio'?'Studio':'Chat')+' · '+galleryDate(record.createdAt));
  meta.append(title,detail,galleryDownloadLink(record));card.append(view,meta);grid.append(card);
 }
}
function showGalleryImage(id){
 const record=galleryRecords.find(item=>item.id===id);if(!record)return;
 gallerySelection=id;const preview=$('galleryPreview');preview.replaceChildren();$('galleryGrid').classList.add('hidden');preview.classList.remove('hidden');
 const back=galleryText('button','← Back to gallery','gallery-action');back.type='button';back.onclick=()=>{renderImageGallery();$('galleryGrid').querySelector('button')?.focus()};
 const picture=galleryPicture(record);picture.className='gallery-full-image';picture.loading='eager';const zoom=document.createElement('button');zoom.type='button';zoom.className='image-preview-zoom';zoom.setAttribute('aria-label','Open full image preview');zoom.onclick=()=>showImagePreview(galleryImageUrl(record),record.prompt,galleryFilename(record));zoom.append(picture);
 const prompt=galleryText('p',record.prompt||'Generated image','gallery-full-prompt');
 const detail=galleryText('small',(record.source==='studio'?'Image Studio':'Chat')+' · '+galleryDate(record.createdAt)+' · '+Math.max(1,Math.round(record.blob.size/1024))+' KB');
 const remove=galleryText('button','Remove from gallery','gallery-action gallery-remove');remove.type='button';
 remove.onclick=async()=>{
  if(!window.confirm('Remove this saved image from your device? It will also disappear from its original chat. Download it first if you want to keep a copy.'))return;
  remove.disabled=true;
  if(!await removeGeneratedImages([record.id])){remove.disabled=false;$('galleryStatus').textContent='The image could not be removed. Try again.';return}
  if(galleryUrls.has(record.id)){URL.revokeObjectURL(galleryUrls.get(record.id));galleryUrls.delete(record.id)}
  galleryRecords=galleryRecords.filter(item=>item.id!==record.id);renderImageGallery();if(active!==null)render();
 };
 const actions=document.createElement('div');actions.className='gallery-preview-actions';actions.append(galleryDownloadLink(record),remove);
 preview.append(back,zoom,prompt,detail,actions);back.focus();
}
async function openImageGallery(){
 const dialog=$('imageGallery');
 showToolWorkspace('gallery');
 const version=++galleryLoadVersion;galleryRecords=[];releaseGalleryUrls();
 $('gallerySearch').value='';$('galleryFilter').value='all';$('galleryGrid').replaceChildren();$('galleryGrid').classList.remove('hidden');$('galleryPreview').replaceChildren();$('galleryPreview').classList.add('hidden');$('galleryStatus').textContent='Loading saved images…';
 const records=await listGeneratedImages();if(version!==galleryLoadVersion||!dialog.open||activeTool!=='gallery')return;
 galleryRecords=records;renderImageGallery();$('gallerySearch').focus();
}
$('imageGalleryOpen').onclick=openImageGallery;
$('galleryClose').onclick=()=>$('imageGallery').close();
$('gallerySearch').oninput=renderImageGallery;
$('galleryFilter').onchange=renderImageGallery;
$('imageGallery').addEventListener('close',()=>{galleryLoadVersion++;releaseGalleryUrls();galleryRecords=[];gallerySelection=null;galleryReturnFocus=null;$('galleryGrid').replaceChildren();$('galleryPreview').replaceChildren()});
window.addEventListener('pagehide',releaseGalleryUrls);

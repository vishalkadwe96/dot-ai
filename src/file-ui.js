let currentAttachment=null, attachmentOwner=null, attachmentReadId=0, attachmentReadingOwner=undefined;
let configuredProvider=null;
function visibleAttachment(){return currentAttachment&&attachmentOwner===active?currentAttachment:null}
function resetAttachment(){currentAttachment=null;attachmentOwner=null;attachmentReadId++;attachmentReadingOwner=undefined;$('fileInput').value='';$('fileModel').checked=false;$('fileError').textContent='';refreshAttachment();adjust()}
function refreshAttachment(){
  if(attachmentReadingOwner!==undefined&&attachmentReadingOwner!==active){attachmentReadId++;attachmentReadingOwner=undefined;$('fileInput').value='';$('fileError').textContent=''}
  if(currentAttachment&&attachmentOwner!==active){currentAttachment=null;attachmentReadId++;attachmentReadingOwner=undefined;$('fileInput').value='';$('fileModel').checked=false;$('fileError').textContent='';$('send').disabled=!$('input').value.trim()}
  const file=visibleAttachment();
  $('filePanel').classList.toggle('hidden',!file);
  $('fileModelRow').classList.toggle('hidden',!file||!configuredProvider||file.text.length>10000);
  if(!file)return;
  $('fileName').textContent=file.name;
  $('fileMeta').textContent=file.extension.toUpperCase()+' · '+Math.max(1,Math.round(file.bytes/1024))+' KB'+(file.extension==='pdf'?' · '+file.pageCount+' pages':'')+(file.truncated?' · text excerpt limit reached':'');
  $('filePrivacy').textContent=$('fileModel').checked?'Selected: file text and question sent to '+configuredProvider+'.':'On-device analysis · raw file not uploaded · answers saved in local history';
}
$('attachFile').onclick=()=>$('fileInput').click();
$('fileInput').onchange=async()=>{
  const chosen=$('fileInput').files[0];
  if(!chosen)return;
  const ticket=++attachmentReadId, owner=active;
  attachmentReadingOwner=owner;
  $('fileError').textContent='';
  try{
    const nameParts=chosen.name.toLowerCase().split('.');
    const extension=nameParts.length>1?nameParts.pop():'';
    if(['jpg','jpeg','png','webp'].includes(extension)||/^image\/(jpeg|png|webp)$/.test(chosen.type)){
      if(window.dotFeaturesReady&&window.dotFeatures.handleVisionFile){
        window.dotFeatures.handleVisionFile(chosen);
      }
      attachmentReadingOwner=undefined;$('fileInput').value='';
      return;
    }
    if(!['txt','md','csv','json','log','pdf'].includes(extension))throw Error('Choose a PDF, TXT, MD, CSV, JSON, LOG, JPG, PNG, or WebP file.');
    let details;
    if(extension==='pdf'){
      const isCurrent=()=>ticket===attachmentReadId&&owner===active;
      details=await extractPdfAttachment(chosen,{isCurrent,onProgress:message=>{if(isCurrent())$('fileError').textContent=message}});
    }else{
      if(chosen.size>262144)throw Error('File exceeds 256 KB. Choose a smaller text file.');
      const text=await chosen.text();
      if(!text.trim()||text.includes('\u0000')||text.includes('\ufffd'))throw Error('Choose a non-empty UTF-8 text file.');
      details={text};
    }
    if(ticket!==attachmentReadId||owner!==active)return;
    $('fileError').textContent='';
    currentAttachment={name:chosen.name.slice(0,140),bytes:chosen.size,extension,...details};
    attachmentOwner=active;
    $('fileModel').checked=false;
    refreshAttachment();adjust();$('input').focus();
  }catch(error){if(ticket===attachmentReadId&&owner===active)$('fileError').textContent=error.message||'Could not read this file.'}
  finally{if(ticket===attachmentReadId){attachmentReadingOwner=undefined;$('fileInput').value=''}}
};
$('removeFile').onclick=resetAttachment;
$('fileModel').onchange=refreshAttachment;
$('fileSummary').onclick=()=>{$('input').value='Summarize this file';adjust();$('input').focus()};
$('fileFacts').onclick=()=>{$('input').value='Analyze key facts';adjust();$('input').focus()};
$('fileAsk').onclick=()=>{$('input').focus()};
window.dotFileReady=true;refreshAttachment();

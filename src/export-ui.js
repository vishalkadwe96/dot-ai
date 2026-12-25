function exportSelected(){return chats.find(c=>c.id===$('exportSelect').value)}
function refreshExport(){
 const chat=exportSelected(),exists=Boolean(chat);
 for(const id of ['exportText','exportMarkdown','exportPrintButton','exportCopy','exportShare'])$(id).disabled=!exists;
 $('exportStatus').textContent=exists?chat.messages.filter(m=>!m.pending).length+' messages · Text transcript; image captions included':'No conversation available to export.';
 $('exportPreview').textContent=exists?exportConversationText(chat):'Start a conversation to export it.';
}
function openExport(){
 const select=$('exportSelect');select.replaceChildren();
 for(const chat of chats){const o=document.createElement('option');o.value=chat.id;o.textContent=chat.title||'Conversation';select.append(o)}
 if(active&&chats.some(c=>c.id===active))select.value=active;
 refreshExport();$('exportModal').showModal();
}
function downloadChat(format){
 const chat=exportSelected();if(!chat)return;
 const blob=new Blob([exportConversationText(chat,format)],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=exportFilename(chat.title,format==='markdown'?'md':'txt');a.click();
 setTimeout(()=>URL.revokeObjectURL(url),30000);$('exportStatus').textContent='Download prepared. Your conversation remains on this device.';
}
$('exportOpen').onclick=openExport;
$('exportClose').onclick=()=>$('exportModal').close();
$('exportSelect').onchange=refreshExport;
$('exportText').onclick=()=>downloadChat('text');
$('exportMarkdown').onclick=()=>downloadChat('markdown');
$('exportCopy').onclick=async()=>{
 const chat=exportSelected();if(!chat)return;
 try{await navigator.clipboard.writeText(exportConversationText(chat));$('exportStatus').textContent='Conversation copied. Paste it wherever you want to share it.'}catch{$('exportStatus').textContent='Clipboard unavailable. Download a transcript instead.'}
};
$('exportShare').onclick=async()=>{
 const chat=exportSelected();if(!chat)return;const text=exportConversationText(chat);
 try{
  if(navigator.share){await navigator.share({title:chat.title,text});$('exportStatus').textContent='Share action completed.'}
  else {await navigator.clipboard.writeText(text);$('exportStatus').textContent='Share sheet unavailable. Copied transcript instead.'}
 }catch(e){$('exportStatus').textContent=e.name==='AbortError'?'Share canceled.':'Sharing unavailable. Use Copy or Download.'}
};
$('exportPrintButton').onclick=()=>{
 const chat=exportSelected();if(!chat)return;$('exportPrint').textContent=exportConversationText(chat);
 $('exportStatus').textContent='Choose Save as PDF in the browser print dialog.';
 window.print();
};
window.addEventListener('afterprint',()=>{$('exportPrint').textContent=''});

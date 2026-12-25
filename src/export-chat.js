function exportConversationText(chat,format='text'){
 if(!chat||!Array.isArray(chat.messages))return '';
 const title=String(chat.title||'Conversation').trim();
 const rows=[format==='markdown'?'# '+title:title,'Exported from Dot AI',''];
 for(const msg of chat.messages){
  if(msg.pending)continue;
  const role=msg.role==='user'?'You':msg.role==='assistant'?'Dot AI':'Error';
  rows.push(format==='markdown'?'## '+role:role+':',String(msg.text||''));
  if(msg.attachmentName)rows.push('[Attachment: '+String(msg.attachmentName)+']');
  if(msg.imagePrompt)rows.push('[Generated image prompt: '+String(msg.imagePrompt)+']');
  rows.push('');
 }
 return rows.join('\n').trimEnd()+'\n';
}
function exportFilename(title,extension){
 const safe=String(title||'conversation').normalize('NFKC').replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,54)||'conversation';
 return 'dot-ai-'+safe+'.'+extension;
}

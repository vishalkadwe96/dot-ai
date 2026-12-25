// Suggestions update only when draft/context changes and never send a message.
let suggestionsSignature='';
function refreshPromptSuggestions(){
  const panel=$('smartSuggestions'), list=$('suggestionList');
  const chat=chats.find(c=>c.id===active);
  const draft=$('input').value;
  const pending=chat?.messages.some(m=>m.pending);
  const prompts=(!draft.trim()&&chat?.messages.at(-1)?.imageContext)||pending||(window.dotFileReady&&visibleAttachment())||(window.dotChatImageReady&&pendingImagePrompt(draft))?[]:suggestPrompts(draft,chat?.messages||[]);
  const signature=JSON.stringify([Boolean(draft.trim()),prompts]);
  if(signature===suggestionsSignature)return;
  suggestionsSignature=signature;
  panel.classList.toggle('hidden',!prompts.length);
  $('suggestionsLabel').textContent=draft.trim()?'Suggested prompts':'Explore next';
  list.replaceChildren();
  for(const prompt of prompts){
    const button=document.createElement('button');
    button.type='button';
    button.className='suggestion-chip';
    button.textContent=prompt;
    button.title='Use prompt (edit before sending)';
    button.onclick=()=>{
      $('input').value=prompt;
      adjust();
      $('input').focus();
    };
    list.append(button);
  }
}
$('input').addEventListener('input',refreshPromptSuggestions);
refreshPromptSuggestions();

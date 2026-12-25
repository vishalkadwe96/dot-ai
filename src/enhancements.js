const speechStatus=(text)=>{const el=$('voiceStatus');el.textContent=text;el.classList.toggle('hidden',!text)};
let recognition=null, listening=false, draft='';
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
function setListening(on){listening=on;$('voice').classList.toggle('listening',on);$('voice').setAttribute('aria-label',on?'Stop listening':'Voice input');}
function openVoice(){
  if(listening&&recognition){recognition.stop();return}
  if(!Recognition){speechStatus('Voice input is not supported in this browser. You can still type a message.');return}
  $('voiceModal').showModal();
}
$('voice').onclick=openVoice;
$('cancelVoice').onclick=()=>$('voiceModal').close();
$('startVoice').onclick=()=>{
  $('voiceModal').close();draft=$('input').value.trim();recognition=new Recognition();
  recognition.lang=$('voiceLang').value;recognition.continuous=false;recognition.interimResults=true;
  recognition.onstart=()=>{setListening(true);speechStatus('Listening… speak now.')}
  recognition.onresult=(e)=>{let text='';for(let i=0;i<e.results.length;i++)text+=e.results[i][0].transcript;$('input').value=[draft,text.trim()].filter(Boolean).join(' ').slice(0,2000);adjust()};
  recognition.onerror=(e)=>{speechStatus(e.error==='not-allowed'?'Microphone access was denied. You can still type a message.':'Voice input was unavailable. Try again or type your message.');setListening(false)};
  recognition.onend=()=>{if(listening){if($('input').value.trim()!==draft)speechStatus('Transcript ready. Review it, then press Send.');else speechStatus('No speech detected. Try again or type a message.')}setListening(false);recognition=null};
  try{recognition.start()}catch{setListening(false);recognition=null;speechStatus('Could not start voice input. Try again or type a message.')}
};
let speakingButton=null;
function speakReply(text,button){
 if(!('speechSynthesis'in window))return;
 if(speakingButton===button){speechSynthesis.cancel();button.textContent='▷ Read aloud';speakingButton=null;return}
 speechSynthesis.cancel();if(speakingButton)speakingButton.textContent='▷ Read aloud';
 const hindi=/[\u0900-\u097f]/.test(text);const utterance=window.dotLiveVoiceReady?prepareVoice(text,hindi?'hi-IN':$('profileVoiceLang').value):new SpeechSynthesisUtterance(text);
 if(!window.dotLiveVoiceReady)utterance.lang=hindi?'hi-IN':'en-IN';
 const voices=speechSynthesis.getVoices();const local=voices.find(v=>v.localService&&v.lang.toLowerCase()===utterance.lang.toLowerCase())||voices.find(v=>v.localService&&v.lang.toLowerCase().startsWith(hindi?'hi':'en'));
 if(local&&!window.dotLiveVoiceReady)utterance.voice=local;
 speakingButton=button;button.textContent='■ Stop reading';
 const reset=()=>{button.textContent='▷ Read aloud';if(speakingButton===button)speakingButton=null};utterance.onend=reset;utterance.onerror=reset;speechSynthesis.speak(utterance);
}
$('overview').onclick=async()=>{
 $('statChats').textContent=chats.length;
 const messages=chats.flatMap(c=>c.messages||[]);$('statMessages').textContent=messages.filter(m=>m.role==='user').length;
 $('statReplies').textContent=messages.filter(m=>m.role==='assistant'&&!m.pending).length;
 $('overviewChats').replaceChildren();
 if(!chats.length){const p=document.createElement('p');p.textContent='No conversations yet.';$('overviewChats').append(p)}
 for(const chat of chats.slice(0,5)){const b=document.createElement('button'),title=document.createElement('span'),count=document.createElement('small');title.textContent=chat.title;count.textContent=chat.messages.length+' messages';b.append(title,count);b.onclick=()=>{$('overviewModal').close();if(window.dotWorkspaceReady)showToolWorkspace('chat');active=chat.id;render();hideMenu()};$('overviewChats').append(b)}
 $('statHealth').textContent='Checking…';$('statLatency').textContent='Backend connection check';$('overviewModal').showModal();const start=performance.now();
 try{const r=await fetch('/api/health',{cache:'no-store'});if(!r.ok)throw Error();await r.json();$('statHealth').textContent='Online';$('statLatency').textContent=Math.round(performance.now()-start)+' ms round trip'}catch{$('statHealth').textContent='Unavailable';$('statLatency').textContent='Could not reach chat API'}
};
$('closeOverview').onclick=()=>$('overviewModal').close();

window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
try{
 const legacy=JSON.parse(localStorage.getItem('nexus-chats-v1')||'[]');
 if(Array.isArray(legacy)&&legacy.length&&!localStorage.getItem(key+':imported')){
  $('importLegacy').classList.remove('hidden');
  $('importLegacy').onclick=()=>{if(!confirm('Import chats saved before login was added into this account? Continue only if these chats belong to you.'))return;const existing=new Set(chats.map(c=>c.id));chats=[...chats,...legacy.filter(c=>c&&typeof c.id==='string'&&typeof c.title==='string'&&Array.isArray(c.messages)&&!existing.has(c.id))];save();localStorage.setItem(key+':imported','1');$('importLegacy').classList.add('hidden');render()}
 }
}catch{}

/* Profile mini-window: accessible from both persistent top avatar and sidebar. */
const popup=$('profilePopover'), topProfile=$('profileTop');
let activeTrigger=null;
function positionProfile(){
 if(!activeTrigger||popup.classList.contains('hidden'))return;
 const frame=$('app').getBoundingClientRect(),anchor=activeTrigger.getBoundingClientRect(),margin=10;
 let left=anchor.right-frame.left-popup.offsetWidth;
 let top=anchor.bottom-frame.top+9;
 left=Math.max(margin,Math.min(left,frame.width-popup.offsetWidth-margin));
 top=Math.max(margin,Math.min(top,frame.height-popup.offsetHeight-margin));
 popup.style.left=left+'px';popup.style.top=top+'px';
}
function closeProfile(restore=false){
 if(popup.classList.contains('hidden'))return;
 popup.classList.add('hidden');topProfile.setAttribute('aria-expanded','false');
 if(restore&&activeTrigger)activeTrigger.focus();activeTrigger=null;
}
function openProfile(trigger){
 if(!popup.classList.contains('hidden')&&activeTrigger===trigger){closeProfile(true);return}
 activeTrigger=trigger;topProfile.setAttribute('aria-expanded',String(trigger===topProfile));popup.classList.remove('hidden');
 $('profileTheme').textContent=document.documentElement.dataset.theme==='dark'?'Light mode':'Dark mode';
 positionProfile();$('profileClose').focus();
}
topProfile.addEventListener('click',()=>openProfile(topProfile));
$('profileClose').onclick=()=>closeProfile(true);
document.addEventListener('pointerdown',e=>{if(!popup.classList.contains('hidden')&&!popup.contains(e.target)&&!topProfile.contains(e.target))closeProfile()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!popup.classList.contains('hidden')){e.preventDefault();closeProfile(true)}});
window.addEventListener('resize',()=>positionProfile());
$('profileSettings').onclick=()=>{const open=$('profileSettingsPanel').classList.toggle('hidden')===false;$('profileSettings').setAttribute('aria-expanded',String(open));positionProfile()};
$('profileTheme').onclick=()=>{$('theme').click();$('profileTheme').textContent=document.documentElement.dataset.theme==='dark'?'Light mode':'Dark mode'};
try{const saved=localStorage.getItem(key+':voiceLang');if(['en-IN','hi-IN','en-US'].includes(saved))$('voiceLang').value=saved}catch{}
$('profileVoiceLang').value=$('voiceLang').value;
function syncVoice(lang){$('voiceLang').value=lang;$('profileVoiceLang').value=lang;try{localStorage.setItem(key+':voiceLang',lang)}catch{}}
$('profileVoiceLang').onchange=e=>syncVoice(e.target.value);$('voiceLang').onchange=e=>syncVoice(e.target.value);
$('profileOverview').onclick=()=>{closeProfile();$('overview').click()};$('profileAbout').onclick=()=>{closeProfile();$('about').click()};

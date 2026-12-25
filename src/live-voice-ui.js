let selectedVoice='danish',previewing=false,activeVoiceChat=null;
try{const value=localStorage.getItem(key+':voicePreset');if(voicePresets[value])selectedVoice=value}catch{}
function speakerDetails(lang,id){
 if(!('speechSynthesis' in window))return {voice:null,known:false,shared:false};
 return voiceAssignments(speechSynthesis.getVoices(),lang)[id]||{voice:null,known:false,shared:false};
}
function describeSpeaker(lang,id){
 const d=speakerDetails(lang,id),name=d.voice?.name;
 return name?'Speaker: '+name+(d.shared?' · shared speaker; pitch/rate style differs':d.known?' · matched voice style':' · device-assigned voice'):'No matching language voice listed. Browser default may be used.';
}
function refreshVoiceDetails(){
 $('voicePreviewStatus').textContent=describeSpeaker($('profileVoiceLang').value,selectedVoice);
 $('liveSpeaker').textContent=describeSpeaker($('liveLanguage').value,selectedVoice);
}
function prepareVoice(text,lang,id=selectedVoice){
  const preset=voicePresets[id]||voicePresets.danish;
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang=lang;
  utterance.pitch=preset.pitch;utterance.rate=preset.rate;
  const voice=speakerDetails(lang,id).voice;
  if(voice)utterance.voice=voice;
  return utterance;
}
function syncVoicePreset(id){if(!voicePresets[id])return;if(id!==selectedVoice&&'speechSynthesis' in window){speechSynthesis.cancel();if(speakingButton){speakingButton.textContent='▷ Read aloud';speakingButton=null}}selectedVoice=id;$('voicePreset').value=id;$('liveVoicePreset').value=id;try{localStorage.setItem(key+':voicePreset',id)}catch{}refreshVoiceDetails()}
for(const el of [$('voicePreset'),$('liveVoicePreset')]){
  for(const [id,preset] of Object.entries(voicePresets)){const option=document.createElement('option');option.value=id;option.textContent=preset.label+' · '+preset.gender;el.append(option)}
  el.onchange=()=>{if(previewing){speechSynthesis.cancel();previewing=false}$('previewVoice').textContent='Preview voice';syncVoicePreset(el.value)};
}
syncVoicePreset(selectedVoice);
$('profileVoiceLang').addEventListener('change',refreshVoiceDetails);
if('speechSynthesis' in window)speechSynthesis.addEventListener?.('voiceschanged',refreshVoiceDetails);
window.addEventListener('storage',e=>{if(e.key===key+':voicePreset'&&voicePresets[e.newValue]&&!liveSession.isRunning())syncVoicePreset(e.newValue)});
function previewSelectedVoice(){
 if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){$('voicePreviewStatus').textContent='Speech playback is not supported by this browser.';return}
 if(liveSession.isRunning())return;
 if(previewing){speechSynthesis.cancel();previewing=false;$('previewVoice').textContent='Preview voice';return}
 speechSynthesis.cancel();if(speakingButton){speakingButton.textContent='▷ Read aloud';speakingButton=null}
 const lang=$('profileVoiceLang').value;
 const text=lang==='hi-IN'?'नमस्ते! मैं डॉट AI हूँ। आज हम क्या सीखें?':'Hi! I am Dot AI. How can I help you today?';
 const u=prepareVoice(text,lang,$('voicePreset').value);previewing=true;$('previewVoice').textContent='Stop preview';
 const done=()=>{previewing=false;$('previewVoice').textContent='Preview voice'};
 u.onend=done;u.onerror=()=>{done();$('voicePreviewStatus').textContent='Voice preview unavailable on this device.'};
 speechSynthesis.speak(u);
}
$('previewVoice').onclick=previewSelectedVoice;
function liveRecognition(onPartial){
 const rec=new Recognition();rec.lang=$('liveLanguage').value;rec.continuous=false;rec.interimResults=true;
 let final='',settled=false,rejectSpeech,timeout;
 const promise=new Promise((resolve,reject)=>{
   rejectSpeech=reject;
   rec.onresult=e=>{
     let interim='';final='';
     for(let i=0;i<e.results.length;i++){
       if(e.results[i].isFinal)final+=e.results[i][0].transcript+' ';else interim+=e.results[i][0].transcript+' ';
     }
     onPartial((final+interim).trim().slice(0,2000));
   };
   rec.onerror=e=>{if(settled)return;settled=true;clearTimeout(timeout);reject(Error(e.error==='not-allowed'||e.error==='service-not-allowed'?'Microphone permission denied. Allow access to start again.':e.error==='no-speech'?'No speech detected. Tap Resume.':'Speech recognition is unavailable. Tap Resume or type instead.'))};
   rec.onend=()=>{clearTimeout(timeout);if(!settled){settled=true;resolve(final.trim().slice(0,2000))}};
   try{rec.start();timeout=setTimeout(()=>{if(!settled){try{rec.stop()}catch{settled=true;resolve(final.trim().slice(0,2000))}}},25000)}
   catch{settled=true;reject(Error('Could not start the microphone.'))}
 });
 return {promise,cancel:()=>{clearTimeout(timeout);if(!settled){settled=true;try{rec.abort()}catch{}rejectSpeech(Error('Stopped'))}}}
}
function liveSpeak(text){
 const u=prepareVoice(text,$('liveLanguage').value,$('liveVoicePreset').value);
 let settled=false,timer,rejectAudio;
 const promise=new Promise((resolve,reject)=>{
   rejectAudio=reject;
   const done=(error)=>{if(settled)return;settled=true;clearTimeout(timer);error?reject(error):resolve()};
   u.onend=()=>done();u.onerror=()=>done(Error('Voice playback unavailable. Read the reply or tap Resume.'));
   try{speechSynthesis.cancel();speechSynthesis.speak(u);timer=setTimeout(()=>{speechSynthesis.cancel();done(Error('Playback timed out. Tap Resume.'))},90000)}catch{done(Error('Could not play the reply.'))}
 });
 return {promise,cancel:()=>{clearTimeout(timer);if(!settled){settled=true;speechSynthesis.cancel();rejectAudio(Error('Stopped'))}}}
}
const liveSession=createVoiceSession({
 recognize:liveRecognition,
 speak:liveSpeak,
 ask:async text=>{
   if(activeVoiceChat!==null&&active!==activeVoiceChat)return {error:'Conversation changed. Start another voice session.'};
   const result=await submit(text,$('liveLanguage').value);
   if(result?.chatId)activeVoiceChat=result.chatId;
   return result;
 },
 update:(status,detail,transcript,reply)=>{
   $('liveState').dataset.state=status.toLowerCase();$('liveStatus').textContent=status;$('liveDetail').textContent=detail;
   $('liveToggle').textContent=status==='Ready'?'Start conversation':status==='Paused'?'Resume':'Pause';
   $('liveLanguage').disabled=!['Ready','Paused'].includes(status);
   $('liveVoicePreset').disabled=!['Ready','Paused'].includes(status);
   if(transcript!==undefined)$('liveTranscript').textContent=transcript;
   if(reply!==undefined)$('liveReply').textContent=reply;
 },
 visible:()=> $('liveVoiceModal').open&&!document.hidden
});
function openLiveVoice(){
 if($('voiceModal').open)$('voiceModal').close();
 if(recognition){try{recognition.abort()}catch{}}
 if(previewing&&'speechSynthesis' in window){speechSynthesis.cancel();previewing=false;$('previewVoice').textContent='Preview voice'}
 closeProfile();
 $('liveLanguage').value=$('profileVoiceLang').value;
 $('liveVoicePreset').value=selectedVoice;
 $('liveTranscript').textContent='Your words will appear here.';
 $('liveReply').textContent='Dot’s spoken reply will appear here.';
 activeVoiceChat=active;
 refreshVoiceDetails();
 liveSession.stop();$('liveVoiceModal').showModal();
 const supported=Boolean(Recognition&&('speechSynthesis' in window)&&('SpeechSynthesisUtterance' in window));
 $('liveToggle').disabled=!supported;
 if(!supported)$('liveDetail').textContent='This browser does not support speech recognition and playback. Try Chrome or Edge, or type a message.';
}
$('liveVoiceOpen').onclick=openLiveVoice;$('orbVoice').onclick=openLiveVoice;$('liveFromVoice').onclick=openLiveVoice;
$('liveLanguage').onchange=()=>{syncVoice($('liveLanguage').value);refreshVoiceDetails()};
$('liveToggle').onclick=()=>{
 if(liveSession.isRunning()){liveSession.pause();return}
 if(visibleAttachment()){$('liveDetail').textContent='Remove the attached file before a voice conversation.';return}
 if($('input').value.trim()){$('liveDetail').textContent='Send or clear your typed draft first, so it will not be lost.';return}
 if(chats.find(c=>c.id===active)?.messages.some(m=>m.pending)){$('liveDetail').textContent='Wait for the current reply before starting.';return}
 activeVoiceChat=active;
 if(speakingButton){speechSynthesis.cancel();speakingButton.textContent='▷ Read aloud';speakingButton=null}
 liveSession.start();
};
$('liveEnd').onclick=()=>{liveSession.stop();$('liveVoiceModal').close()};
$('liveVoiceModal').addEventListener('cancel',()=>liveSession.stop());
$('liveVoiceModal').addEventListener('close',()=>liveSession.stop());
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(liveSession.isRunning())liveSession.pause();if(previewing&&'speechSynthesis' in window){speechSynthesis.cancel();previewing=false;$('previewVoice').textContent='Preview voice'}}});
window.addEventListener('pagehide',()=>{liveSession.stop();if('speechSynthesis'in window)speechSynthesis.cancel()});
window.dotLiveVoiceReady=true;

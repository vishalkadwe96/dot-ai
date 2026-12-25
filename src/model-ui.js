let modelConnection=null;
async function checkModelConnection(){
 $('modelConnectionState').textContent='Checking chat backend…';$('modelConnectionDetail').textContent='';
 $('modelTest').disabled=true;
 try{
  const res=await fetch('/api/health',{cache:'no-store'});if(!res.ok)throw Error();
  const info=await res.json();modelConnection=info;
  if(info.mode==='generative'){
   $('modelConnectionState').textContent='Generative AI configured';
   $('modelConnectionDetail').textContent=(info.provider==='groq'?'Groq':'OpenAI')+' · '+info.model+' · A live test is available to verify this connection.';
   $('modelTest').disabled=false;$('modelSetup').classList.add('hidden');
  }else{
   $('modelConnectionState').textContent='Demo model active';
   $('modelConnectionDetail').textContent='The local bilingual demo handles selected topics. Groq’s real AI endpoint is built but needs a server-side API key.';
   $('modelSetup').classList.remove('hidden');
  }
 }catch{modelConnection=null;$('modelConnectionState').textContent='Chat API unavailable';$('modelConnectionDetail').textContent='Try refreshing the connection.'}
}
function openModelConnection(){$('modelModal').showModal();void checkModelConnection()}
$('serverStatus').onclick=openModelConnection;
$('modelOpen').onclick=()=>{closeProfile();openModelConnection()};
$('modelClose').onclick=()=>$('modelModal').close();
$('modelRefresh').onclick=checkModelConnection;
$('modelTest').onclick=async()=>{
 if(modelConnection?.mode!=='generative')return;
 $('modelTest').disabled=true;$('modelTestResult').textContent='Testing configured provider…';
 try{
  const r=await fetch('/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:'Reply with a brief sentence confirming you received this test.',language:'en-IN'})});
  const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'Test failed.');
  if(!data.reply||data.model==='naive-bayes-demo')throw Error('Generative AI is not active.');
  $('modelTestResult').textContent='Live reply received from '+data.model+': '+data.reply.slice(0,160);
 }catch(e){$('modelTestResult').textContent=e.message||'Could not reach the model.'}
 finally{$('modelTest').disabled=false}
};

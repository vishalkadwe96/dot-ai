// A turn-based voice loop. All audio I/O stays in browser speech APIs.
function createVoiceSession({recognize,speak,ask,update,visible}){
  let generation=0,running=false,cancelRecognition=null,cancelSpeech=null;
  const valid=token=>running&&token===generation&&visible();
  function halt(label='Paused',detail='Tap Resume to continue.'){
    generation++;running=false;
    const a=cancelRecognition,b=cancelSpeech;cancelRecognition=cancelSpeech=null;
    try{a?.()}catch{}try{b?.()}catch{};
    update(label,detail);
  }
  async function listen(token){
    if(!valid(token))return;
    update('Listening','Speak a question. Dot will reply after you finish.');
    try{
      const operation=recognize(part=>{if(valid(token))update('Listening','Speak a question.',part)});
      cancelRecognition=operation.cancel;
      const text=(await operation.promise||'').trim();
      if(!valid(token))return;cancelRecognition=null;
      if(!text){halt('Paused','No speech detected. Resume when you are ready.');return}
      update('Thinking','Waiting for Dot’s reply…',text);
      const answer=await ask(text);
      if(!valid(token))return;
      if(!answer?.reply){halt('Paused',answer?.error||'No reply received. Try again.');return}
      update('Speaking','Dot is reading the reply aloud.',text,answer.reply);
      const audio=speak(answer.reply);
      cancelSpeech=audio.cancel;
      await audio.promise;
      if(!valid(token))return;cancelSpeech=null;
      await new Promise(resolve=>setTimeout(resolve,300));
      if(valid(token))void listen(token);
    }catch(error){
      if(valid(token))halt('Paused',error?.message||'Voice was interrupted. Resume or type your message.');
    }
  }
  return {
    start(){if(running)return;running=true;generation++;void listen(generation)},
    pause(){halt()},
    stop(){halt('Ready','Start a hands-free conversation.')},
    isRunning:()=>running
  };
}

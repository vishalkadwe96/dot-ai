// One workspace and one state store. Layout changes never reload, recreate chat,
// or rebind the existing feature handlers.
(function interfaceControls(){
  const root=document.documentElement, app=$('app');
  const accountKey=key+':interface-v1', pinkThemeKey='dot-ai-pink-theme-v1';
  const choices=[...document.querySelectorAll('[data-interface-choice]')];
  const valid=['pink','nebula','sky'];
  let current='pink',pinkTheme=root.dataset.theme==='dark'?'dark':'light';
  let collapsedByLayout={pink:app.classList.contains('collapsed'),nebula:false,sky:true};
  try{const old=localStorage.getItem(accountKey);if(valid.includes(old))current=old;const oldTheme=localStorage.getItem(accountKey+':pinkTheme');if(['light','dark'].includes(oldTheme))pinkTheme=oldTheme}catch{}
  function setInterface(next,persist=true){
    if(!valid.includes(next))return;
    if(root.dataset.interface)collapsedByLayout[current]=app.classList.contains('collapsed');
    current=next;root.dataset.interface=next;
    root.dataset.theme=next==='nebula'?'dark':next==='sky'?'light':pinkTheme;
    app.classList.toggle('collapsed',collapsedByLayout[next]);
    hideMenu();
    for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.interfaceChoice===next));
    $('profileTheme').textContent=pinkTheme==='dark'?'Light mode':'Dark mode';
    if(persist){try{localStorage.setItem(accountKey,next);localStorage.setItem(accountKey+':pinkTheme',pinkTheme)}catch{}}
    positionProfile();
  }
  choices.forEach(b=>b.addEventListener('click',()=>setInterface(b.dataset.interfaceChoice)));
  $('profileTheme').onclick=()=>{
    if(current!=='pink')return;
    pinkTheme=pinkTheme==='dark'?'light':'dark';
    try{localStorage.setItem(pinkThemeKey,pinkTheme)}catch{}
    setInterface('pink');
  };
  $('theme').onclick=$('profileTheme').onclick;
  $('interfaceNew').onclick=()=>newChat();
  $('skyStart').onclick=()=>$('input').focus();
  $('skyAttach').onclick=()=>$('attachFile').click();
  $('composerChat').onclick=()=>showToolWorkspace('chat');
  $('composerImages').onclick=()=>$('imageStudioOpen').click();
  $('composerKnowledge').onclick=()=>$('knowledgeOpen').click();
  setInterface(current,false);
})();

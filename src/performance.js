// Motion tuning: local, compositor-only transforms; no runtime GPU detection or network tracking.
(function performanceControls(){
 const root=document.documentElement,zone=$('orbVoice'),modeSelect=$('motionMode'),chip=$('motionChip'),description=$('motionDescription');
 const storageKey='dot-ai-motion-v1:'+root.dataset.account;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const pointerFine=matchMedia('(pointer:fine)');
 const modes={smooth:'Smooth: gentle continuous flow and subtle scroll motion.',lite:'Lite: no continuous animations or expensive visual effects.',enhanced:'Enhanced: richer continuous flow, glow and ring effects.'};
 let mode='smooth',visible=true,pointerFrame=0,scrollFrame=0,rect=null,lastY=0,choiceExplicit=false;
 try{const saved=localStorage.getItem(storageKey);if(saved&&modes[saved]){mode=saved;choiceExplicit=true}}catch{}
 function resetTransform(){
   zone.style.removeProperty('--scroll-offset');zone.style.removeProperty('--shift-x');zone.style.removeProperty('--shift-y');zone.style.removeProperty('--tilt-x');zone.style.removeProperty('--tilt-y');rect=null;
 }
 function apply(next,persist=false){
   if(!modes[next])return;mode=next;root.dataset.motion=mode;modeSelect.value=mode;chip.textContent=mode[0].toUpperCase()+mode.slice(1);chip.dataset.lite=String(mode==='lite');
   chip.title=mode==='lite'?'Switch to Smooth motion':'Switch to Lite motion';
   chip.setAttribute('aria-label','Motion mode: '+mode+'. Click to switch.');
   description.textContent=modes[mode];resetTransform();
   if(persist){choiceExplicit=true;try{localStorage.setItem(storageKey,mode)}catch{}}
   syncActive();
 }
 function syncActive(){zone.classList.toggle('active-motion',visible&&!document.hidden&&!reduced.matches&&mode!=='lite')}
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;syncActive();if(!visible)resetTransform()},{root:feed,threshold:.05});observer.observe(zone);
 function allowed(){return visible&&!document.hidden&&!reduced.matches&&mode!=='lite'}
 modeSelect.onchange=()=>apply(modeSelect.value,true);
 chip.onclick=()=>apply(mode==='lite'?'smooth':'lite',true);
 apply(mode);
 document.addEventListener('visibilitychange',()=>{syncActive();if(document.hidden)resetTransform()});
 reduced.addEventListener?.('change',()=>{syncActive();resetTransform()});
 window.addEventListener('resize',()=>{rect=null;resetTransform()},{passive:true});
 feed.addEventListener('scroll',()=>{
   rect=null;if(!allowed())return;lastY=feed.scrollTop;
   if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;if(!allowed())return;const max=mode==='enhanced'?14:7;zone.style.setProperty('--scroll-offset',Math.max(-max,-lastY*.035)+'px')})
 },{passive:true});
 let pointerX=0,pointerY=0;
 zone.addEventListener('pointerenter',()=>{if(allowed()&&pointerFine.matches)rect=zone.getBoundingClientRect()},{passive:true});
 zone.addEventListener('pointermove',e=>{
   if(!allowed()||!pointerFine.matches)return;
   pointerX=e.clientX;pointerY=e.clientY;
   if(pointerFrame)return;
   pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;if(!allowed())return;
     if(!rect)rect=zone.getBoundingClientRect();
     if(!rect.width||!rect.height)return;
     const x=Math.max(-1,Math.min(1,(pointerX-rect.left-rect.width/2)/(rect.width/2))),y=Math.max(-1,Math.min(1,(pointerY-rect.top-rect.height/2)/(rect.height/2)));
     const shift=mode==='enhanced'?9:4,tilt=mode==='enhanced'?8:3;
     zone.style.setProperty('--shift-x',x*shift+'px');zone.style.setProperty('--shift-y',y*shift*.7+'px');zone.style.setProperty('--tilt-x',-y*tilt+'deg');zone.style.setProperty('--tilt-y',x*tilt+'deg')
   });
 },{passive:true});
 zone.addEventListener('pointerleave',()=>{if(pointerFrame){cancelAnimationFrame(pointerFrame);pointerFrame=0}rect=null;for(const n of ['--shift-x','--shift-y','--tilt-x','--tilt-y'])zone.style.removeProperty(n)},{passive:true});
 // One short, nonpersistent frame sample after load: only lower motion if many frames are slow.
 // It stops after at most 80 frames; no constant performance monitor.
 if(!choiceExplicit&&!reduced.matches){
   setTimeout(()=>{let total=0,slow=0,last=0;
     function sample(now){
       if(choiceExplicit||mode!=='smooth'||document.hidden||!visible)return;
       if(last){total++;if(now-last>42&&now-last<500)slow++}last=now;
       if(total>=80){if(slow>=25)apply('lite');return}requestAnimationFrame(sample)
     }requestAnimationFrame(sample)
   },1600)
 }
})();

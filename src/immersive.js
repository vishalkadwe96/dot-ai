// Idle CSS flow plus pointer/scroll parallax on the two alternate home views. No persistent RAF.
(function immersiveDepth(){
 const root=document.documentElement,scene=$('immersiveScene'),main=$('mainWorkspace'),workspace=scene.parentElement,feedEl=$('feed');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(pointer:fine)');
 let frame=0,rect=null,x=0,y=0,scroll=0;
 const isActive=()=>['nebula','sky'].includes(root.dataset.interface)&&root.dataset.motion!=='lite'&&!reduced.matches&&!document.hidden&&main.classList.contains('home-view')&&main.dataset.workspace==='chat';
 function reset(){if(frame)cancelAnimationFrame(frame);frame=0;x=y=scroll=0;rect=null;for(const key of ['--depth-x','--depth-y','--depth-scroll'])scene.style.removeProperty(key)}
 function sync(){const active=isActive();scene.classList.toggle('is-visible',active);if(!active)reset()}
 function paint(){frame=0;if(!isActive())return;const strength=root.dataset.motion==='enhanced'?18:9;scene.style.setProperty('--depth-x',(x*strength).toFixed(1)+'px');scene.style.setProperty('--depth-y',(y*strength).toFixed(1)+'px');scene.style.setProperty('--depth-scroll',(-Math.min(18,scroll*.045)).toFixed(1)+'px')}
 function request(){if(!frame)frame=requestAnimationFrame(paint)}
 workspace.addEventListener('pointerenter',()=>{if(isActive()&&fine.matches)rect=workspace.getBoundingClientRect()},{passive:true});
 workspace.addEventListener('pointermove',e=>{if(!isActive()||!fine.matches)return;if(!rect)rect=workspace.getBoundingClientRect();if(!rect.width||!rect.height)return;x=Math.max(-1,Math.min(1,(e.clientX-rect.left)/rect.width*2-1));y=Math.max(-1,Math.min(1,(e.clientY-rect.top)/rect.height*2-1));request()},{passive:true});
 workspace.addEventListener('pointerleave',()=>{x=y=0;rect=null;if(isActive())request();else reset()},{passive:true});
 feedEl.addEventListener('scroll',()=>{if(isActive()){rect=null;scroll=feedEl.scrollTop;request()}},{passive:true});
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-interface','data-motion']});
 new MutationObserver(sync).observe(main,{attributes:true,attributeFilter:['class','data-workspace']});
 document.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',sync);
 window.addEventListener('resize',()=>{rect=null},{passive:true});sync();
})();

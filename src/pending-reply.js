// Pending UI shares the actual request state, not a fabricated progress percent.
function pendingReplyLabel(msg){
 return msg.imageContext?'Creating your image…':msg.fileContext?'Analyzing your file…':'Dot is processing your message…';
}
function renderPendingReply(msg,row,bubble){
 row.classList.add('pending-message');bubble.classList.add('pending-bubble');
 bubble.setAttribute('aria-busy','true');
 const status=document.createElement('div');status.className='reply-processing';status.setAttribute('role','status');
 const orb=document.createElement('span');orb.className='processing-orb';orb.setAttribute('aria-hidden','true');
 const ring=document.createElement('i');ring.className='processing-ring';orb.append(ring);
 const details=document.createElement('div');details.className='processing-details';
 const label=document.createElement('span');label.className='processing-label';label.textContent=pendingReplyLabel(msg);
 const dots=document.createElement('span');dots.className='processing-dots';dots.setAttribute('aria-hidden','true');
 for(let i=0;i<3;i++)dots.append(document.createElement('i'));
 details.append(label,dots);status.append(orb,details);bubble.append(status);
}
async function finishPendingPresentation(start,voiceLanguage){
 // Keep the feedback perceptible for instant demo responses; no extra delay on
 // voice turns, reduced motion, Lite or while the page is hidden.
 if(voiceLanguage||document.hidden||document.documentElement.dataset.motion==='lite'||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const wait=Math.max(0,560-(performance.now()-start));
 if(wait)await new Promise(resolve=>setTimeout(resolve,wait));
}

// Persistent, non-modal tool workspaces. The left navigation never becomes inert.
const toolPanels={images:$('imageStudio'),gallery:$('imageGallery'),knowledge:knowledgeDialog};
const toolButtons={chat:$('newrail'),images:$('imageStudioOpen'),gallery:$('imageGalleryOpen'),knowledge:$('knowledgeOpen')};
const toolTitles={chat:'Personal workspace',images:'Image Studio',gallery:'Image Gallery',knowledge:'Ask Q&A · Knowledge Base'};
const toolHost=$('toolHost'),workspaceRoot=$('mainWorkspace');
let activeTool='chat';
const releaseSuffix=$('workspaceCaption').textContent.match(/ · v\d+$/)?.[0]||'';
for(const panel of Object.values(toolPanels)){
 panel.classList.add('workspace-tool');panel.hidden=true;toolHost.append(panel);
}
function showToolWorkspace(name){
 if(!Object.hasOwn(toolButtons,name))name='chat';
 activeTool=name;
 workspaceRoot.dataset.workspace=name;
 const isChat=name==='chat';
 toolHost.classList.toggle('hidden',isChat);
 for(const [id,panel] of Object.entries(toolPanels)){
   const selected=id===name;
   panel.hidden=!selected;
   if(selected&&!panel.open)panel.show(); // Nonmodal: sidebar and top controls stay active.
 }
 for(const [id,button] of Object.entries(toolButtons)){
   const selected=id===name;
   button.classList.toggle('active',selected);
   if(selected)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 }
 $('workspaceCaption').textContent=toolTitles[name]+releaseSuffix;
 hideMenu();
 closeProfile();
 if(!isChat)toolHost.scrollTop=0;
}
$('newrail').onclick=()=>showToolWorkspace('chat');
$('imageStudioClose').onclick=()=>showToolWorkspace('chat');
$('galleryClose').onclick=()=>showToolWorkspace('chat');
$('knowledgeClose').onclick=()=>showToolWorkspace('chat');
for(const panel of Object.values(toolPanels)){
 panel.addEventListener('close',()=>{if(panel===toolPanels[activeTool])showToolWorkspace('chat')});
}
window.dotWorkspaceReady=true;
showToolWorkspace('chat');

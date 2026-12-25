// Shared full-size image preview for chat and Image Studio; no extra generation.
function showImagePreview(url,alt,downloadName){
 if(typeof url!=='string'||!url.startsWith('blob:'))return;
 const preview=$('imagePreviewModal'),img=$('imagePreviewFull');
 img.src=url;img.alt=alt||'Generated AI image';
 $('imagePreviewPrompt').textContent=alt||'Generated AI image';
 $('imagePreviewDownload').href=url;$('imagePreviewDownload').download=downloadName||'dot-ai-image.jpg';
 if(!preview.open)preview.showModal();
}
$('imagePreviewClose').onclick=()=>$('imagePreviewModal').close();
$('imagePreviewModal').addEventListener('click',e=>{if(e.target===$('imagePreviewModal'))$('imagePreviewModal').close()});
$('imagePreviewModal').addEventListener('close',()=>{$('imagePreviewFull').removeAttribute('src');$('imagePreviewDownload').removeAttribute('href')});
$('imageStudioPreview').onclick=()=>{
 const image=$('imageResult'),link=$('downloadImage');
 if(image.src&&generatedImageUrl)showImagePreview(generatedImageUrl,image.alt,link.download);
};

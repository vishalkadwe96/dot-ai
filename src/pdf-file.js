// Lazy, same-origin PDF.js parser. The selected PDF never leaves the browser.
const dotPdfLimits=Object.freeze({bytes:4*1024*1024,pages:50,chars:120000,ms:25000});
let dotPdfModulePromise=null;
function getDotPdfModule(){
  if(!dotPdfModulePromise)dotPdfModulePromise=import('/assets/pdf.min.mjs').then(pdfjs=>{
    pdfjs.GlobalWorkerOptions.workerSrc='/assets/pdf.worker.min.mjs';
    return pdfjs;
  }).catch(error=>{dotPdfModulePromise=null;throw error});
  return dotPdfModulePromise;
}
function pdfPageText(items,limit=dotPdfLimits.chars){
  let text='',truncated=false;
  for(const item of items||[]){
    if(typeof item.str!=='string')continue;
    const part=item.str.replace(/[\u0000]/g,'').trim();
    const next=part?part+(item.hasEOL?'\n':' '):(item.hasEOL&&text&&!text.endsWith('\n')?'\n':'');
    if(text.length+next.length>limit){text+=next.slice(0,Math.max(0,limit-text.length));truncated=true;break}
    text+=next;
  }
  return {text:text.trim().replace(/[ \t]+\n/g,'\n').replace(/[ \t]{2,}/g,' '),truncated};
}
async function extractPdfAttachment(file,{isCurrent=()=>true,onProgress=()=>{},pdfModule=null}={}){
  if(!file||!Number.isFinite(file.size)||file.size<5)throw Error('Choose a valid, non-empty PDF.');
  if(file.size>dotPdfLimits.bytes)throw Error('PDF exceeds 4 MB. Choose a smaller PDF.');
  let loadingTask=null, timer=null, timedOut=false, wasPassword=false;
  const stillCurrent=()=>{if(timedOut)throw Error('PDF took too long to read. Try a simpler or smaller PDF.');if(!isCurrent())throw Error('PDF reading was cancelled.')};
  try{
    onProgress('Preparing the on-device PDF reader…');
    const job=(async()=>{
      const buffer=await file.arrayBuffer();stillCurrent();
      const data=new Uint8Array(buffer);
      if(!new TextDecoder().decode(data.slice(0,1024)).includes('%PDF-'))throw Error('The selected file is not a valid PDF.');
      const pdfjs=pdfModule||await getDotPdfModule();stillCurrent();
      const assets=typeof location==='object'?{
        cMapUrl:new URL('/assets/cmaps/',location.origin).href,cMapPacked:true,
        standardFontDataUrl:new URL('/assets/standard_fonts/',location.origin).href
      }:{};
      loadingTask=pdfjs.getDocument({data,...assets,disableWorkerRendering:true,disableFontFace:true,useSystemFonts:false,enableXfa:false,useWasm:false,disableAutoFetch:true,disableStream:true,disableRange:true,stopAtErrors:false,verbosity:0});
      loadingTask.onPassword=()=>{wasPassword=true;void loadingTask.destroy().catch(()=>{})};
      const doc=await loadingTask.promise;stillCurrent();
      if(doc.numPages>dotPdfLimits.pages)throw Error('PDF has '+doc.numPages+' pages. Choose a PDF of 50 pages or fewer.');
      const pages=[];let used=0,truncated=false;
      for(let p=1;p<=doc.numPages;p++){
        stillCurrent();
        onProgress('Reading PDF locally · page '+p+' of '+doc.numPages+'…');
        const page=await doc.getPage(p);
        try{
          const content=await page.getTextContent({includeMarkedContent:false});
          stillCurrent();
          const result=pdfPageText(content.items,dotPdfLimits.chars-used);
          if(result.truncated)truncated=true;
          used+=result.text.length;
          pages.push({page:p,text:result.text});
        }finally{try{page.cleanup()}catch{}}
        if(used>=dotPdfLimits.chars){if(p<doc.numPages)truncated=true;break}
      }
      const nonEmpty=pages.filter(p=>p.text.trim());
      if(!nonEmpty.length)throw Error('No selectable text found. This may be a scanned PDF; OCR is not supported yet.');
      return {text:nonEmpty.map(p=>'[Page '+p.page+']\n'+p.text).join('\n\n').slice(0,dotPdfLimits.chars),pages,pageCount:doc.numPages,truncated};
    })();
    const expired=new Promise((_,reject)=>{timer=setTimeout(()=>{timedOut=true;reject(Error('PDF took too long to read. Try a simpler or smaller PDF.'))},dotPdfLimits.ms)});
    return await Promise.race([job,expired]);
  }catch(error){
    if(wasPassword||error?.name==='PasswordException')throw Error('This PDF is password-protected. Unlock it locally, then select the unlocked copy.');
    if(timedOut)throw Error('PDF took too long to read. Try a simpler or smaller PDF.');
    if(error?.name==='InvalidPDFException')throw Error('Could not read this PDF. It may be damaged or invalid.');
    if(error?.name==='MissingPDFException')throw Error('PDF data was unavailable.');
    if(error?.name==='UnexpectedResponseException'||error?.name==='TypeError')throw Error('PDF reader could not load. Refresh and try again.');
    throw error;
  }finally{
    if(timer)clearTimeout(timer);
    if(loadingTask)void loadingTask.destroy().catch(()=>{});
  }
}

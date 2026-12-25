import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
const context=vm.createContext({TextDecoder,Uint8Array,setTimeout,clearTimeout,console});
vm.runInContext(fs.readFileSync('src/pdf-file.js','utf8')+'\n'+fs.readFileSync('src/file-analysis.js','utf8'),context);
function tinyPdf(lines){
  const font=3+lines.length*2;
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+lines.length+' /Kids ['+lines.map((_,i)=>(3+i*2)+' 0 R').join(' ')+'] >>'];
  for(let i=0;i<lines.length;i++){
    const stream='BT /F1 12 Tf 72 720 Td ('+lines[i].replace(/[()\\]/g,'\\$&')+') Tj ET\n';
    objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 '+font+' 0 R >> >> /Contents '+(4+i*2)+' 0 R >>','<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'endstream');
  }
  objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  let pdf='%PDF-1.4\n';const offsets=[0];
  for(let i=0;i<objs.length;i++){offsets.push(Buffer.byteLength(pdf));pdf+=(i+1)+' 0 obj\n'+objs[i]+'\nendobj\n'}
  const xref=Buffer.byteLength(pdf);pdf+='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return new Blob([pdf],{type:'application/pdf'});
}
const file=tinyPdf(['Project launch is planned for June.','Vishal owns quality assurance. The revenue target is 300.']);
const extracted=await context.extractPdfAttachment(file,{pdfModule:pdfjs});
assert.equal(extracted.pageCount,2);
assert.match(extracted.text,/\[Page 1\]\nProject launch/);
assert.match(extracted.text,/\[Page 2\]\nVishal owns quality assurance/);
const attachment={name:'project.pdf',extension:'pdf',...extracted};
const answer=context.analyzeAttachedFile(attachment,'Who owns quality assurance?');
assert.match(answer,/\[Page 2\] Vishal owns quality assurance/);
assert.match(context.analyzeAttachedFile(attachment,'Summarize this PDF'),/\[Page 1\]/);
assert.match(context.analyzeAttachedFile(attachment,'Show page 2'),/\[Page 2\]/);
assert.doesNotMatch(context.analyzeAttachedFile(attachment,'Show page 2'),/\[Page 1\]/);
assert.match(context.analyzeAttachedFile(attachment,'Marketing calendar'),/No matching passage/);
await assert.rejects(()=>context.extractPdfAttachment(new Blob(['not a pdf'],{type:'application/pdf'}),{pdfModule:pdfjs}),/not a valid PDF/);
await assert.rejects(()=>context.extractPdfAttachment({size:4*1024*1024+1},{pdfModule:pdfjs}),/exceeds 4 MB/);
await assert.rejects(()=>context.extractPdfAttachment(tinyPdf(Array.from({length:51},()=> 'Page text')),{pdfModule:pdfjs}),/51 pages/);
await assert.rejects(()=>context.extractPdfAttachment(tinyPdf(['']),{pdfModule:pdfjs}),/No selectable text/);
await assert.rejects(()=>context.extractPdfAttachment(file,{pdfModule:pdfjs,isCurrent:()=>false}),/cancelled/);
console.log('PASS real PDF.js text extraction, precise page citations, summary, questions, invalid/scanned/oversize/page-limit/cancel handling.');

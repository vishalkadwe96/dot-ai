// File parsing and extractive analysis run entirely in the visitor's browser.
const fileStop = new Set('a an the and or of to in on for is are was were be with by from at as that this it he she they we you your their our can will would could should what when where how why does do did me my tell about please file document summary summarize explain show find give key points facts text information data analyze analysis'.split(' '));
function fileWords(s){return (String(s).toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]).filter(w=>w.length>1&&!fileStop.has(w))}
function fileTerms(s){const counts=new Map();for(const w of fileWords(s))if(!/^\d+$/.test(w))counts.set(w,(counts.get(w)||0)+1);return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,8)}
function fileSegments(text){return text.trim().split(/\n+|(?<=[.!?।])\s+/u).map(x=>x.trim()).filter(Boolean).flatMap(s=>s.length>540?s.match(/[\s\S]{1,540}/g):[s]).slice(0,3000)}
function fileCsv(text){
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else if(quoted||cell==='')quoted=!quoted;else cell+=c}
    else if(!quoted&&c===','){row.push(cell);cell=''}
    else if(!quoted&&(c==='\r'||c==='\n')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell=''}
    else cell+=c;
  }
  if(quoted)throw Error('CSV contains an unclosed quote.');
  row.push(cell);if(row.some(x=>x.trim()))rows.push(row);
  return rows;
}
function fileNum(s){const t=String(s??'').trim();return t&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t)&&Number.isFinite(Number(t))?Number(t):null}
function csvFacts(text,question){
  let rows;try{rows=fileCsv(text)}catch(e){return e.message}
  if(!rows.length)return 'No CSV records were found.';
  const names=rows[0], data=rows.slice(1);const width=names.length;
  const facts=['CSV overview',data.length+' data rows · '+width+' columns','Columns: '+names.slice(0,18).map(x=>x.slice(0,60)).join(', ')];
  const irregular=data.filter(r=>r.length!==width).length;if(irregular)facts.push('Warning: '+irregular+' rows have a different number of fields.');
  const query=String(question).toLowerCase(), stats=[];
  for(let i=0;i<Math.min(width,60);i++){
    const nums=data.map(r=>fileNum(r[i])).filter(n=>n!==null);
    if(!nums.length)continue;
    const sum=nums.reduce((a,b)=>a+b,0), min=nums.reduce((a,b)=>Math.min(a,b),Infinity),max=nums.reduce((a,b)=>Math.max(a,b),-Infinity);
    const fmt=v=>Number.isFinite(v)?new Intl.NumberFormat('en-IN',{maximumFractionDigits:4}).format(v):'out of range';
    stats.push({name:names[i]||'Column '+(i+1),line:(names[i]||'Column '+(i+1))+': sum '+fmt(sum)+' · average '+fmt(sum/nums.length)+' · min '+fmt(min)+' · max '+fmt(max)+' ('+nums.length+' numeric values)'});
  }
  const matching=stats.filter(s=>s.name.trim()&&query.includes(s.name.toLowerCase().trim()));
  if(stats.length)facts.push('\nNumeric columns\n'+(matching.length?matching:stats).slice(0,8).map(s=>'• '+s.line).join('\n'));
  if(!/summary|summar|overview|analy|key facts|count|rows|columns|total|sum|average|mean|min|max/i.test(query)){
    const words=[...new Set(fileWords(query))].slice(0,48);const matches=data.map((r,i)=>{const rowWords=new Set(fileWords(r.join(' ')));return {r,i,score:words.filter(w=>rowWords.has(w)).length}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,5);
    facts.push(matches.length?'\nMatching rows\n'+matches.map(x=>'• Row '+(x.i+2)+': '+x.r.join(' | ').slice(0,350)).join('\n'):'\nNo matching data rows found for that question.');
  }
  return facts.join('\n');
}
function analyzePdfFile(file,question){
  const pages=Array.isArray(file.pages)?file.pages:[];
  const source=pages.flatMap(p=>fileSegments(p.text).map(s=>({page:p.page,s}))).slice(0,3000);
  const header='On-device PDF analysis · '+file.name+'\n';
  const readable=pages.filter(p=>p.text.trim()).length;
  const coverage=file.pageCount+' pages · '+readable+' pages with extracted text'+(file.truncated?' · excerpt limit reached; analysis covers available text only':'');
  if(!source.length)return header+'\nNo selectable text found. Scanned PDFs require OCR, which is not yet supported.';
  const terms=fileTerms(source.map(x=>x.s).join(' '));
  const words=source.map(x=>fileWords(x.s));
  const summary=/summar|overview|key facts|analy[sz]|key points|मुख्य|सारांश|संक्षेप/i.test(question);
  const number=String(question).match(/(?:page\s*|पेज\s*|पृष्ठ\s*)(\d+)/i);
  const pageFilter=number?Number(number[1]):null;
  const scoped=source.map((x,i)=>({...x,i})).filter(x=>!number||x.page===pageFilter);
  if(number&&!scoped.length)return header+'\n'+coverage+'\nNo extracted text is available for page '+pageFilter+'.';
  let chosen=[];
  if(summary){
    const weights=new Map(terms);
    chosen=scoped.map(x=>({...x,score:words[x.i].reduce((n,w)=>n+Math.min(weights.get(w)||0,10),0)/Math.sqrt(Math.max(words[x.i].length,1))+(x.i===0?3:0)})).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,5).sort((a,b)=>a.i-b.i);
  }else{
    const query=[...new Set(fileWords(question.replace(/(?:page\s*|पेज\s*|पृष्ठ\s*)\d+/ig,'')))].slice(0,48);
    const ranked=scoped.map(x=>{const segmentWords=new Set(words[x.i]);return {...x,score:query.filter(w=>segmentWords.has(w)).length}});
    chosen=ranked.filter(x=>x.score>0||(number&&!query.length)).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,5);
  }
  if(!chosen.length)return header+'\n'+coverage+'\nNo matching passage was found in the extracted text. Try a specific word from the PDF or select Summary.';
  return header+'\n'+coverage+'\n\n'+(summary?'Key excerpts':'Relevant passages')+'\n'+chosen.map(x=>'• [Page '+x.page+'] '+x.s).join('\n')+(summary&&terms.length?'\n\nFrequent terms: '+terms.map(x=>x[0]).join(', '):'')+'\n\nThese are extractive, page-cited passages from the available PDF text, not an LLM-generated answer.';
}
function analyzeAttachedFile(file,question){
  const {text,extension}=file;
  const header='On-device file analysis · '+file.name+'\n';
  if(extension==='pdf')return analyzePdfFile(file,question);
  if(extension==='csv')return header+'\n'+csvFacts(text,question);
  let jsonInfo='';
  if(extension==='json'){try{const obj=JSON.parse(text);jsonInfo=Array.isArray(obj)?'JSON array: '+obj.length+' items.\n':obj&&typeof obj==='object'?'JSON object keys: '+Object.keys(obj).slice(0,20).join(', ').slice(0,600)+'\n':''}catch{return header+'\nThis is not valid JSON.'}}
  const segments=fileSegments(text), words=fileWords(text), terms=fileTerms(text);
  const summaryIntent=/summar|overview|key facts|analy[sz]|key points|मुख्य|सारांश/i.test(question);
  if(summaryIntent){
    const weights=new Map(terms), chosen=segments.map((s,i)=>({s,i,score:fileWords(s).reduce((n,w)=>n+Math.min(weights.get(w)||0,10),0)/Math.sqrt(Math.max(fileWords(s).length,1))+(i===0?3:0)})).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,5).sort((a,b)=>a.i-b.i);
    return header+'\n'+jsonInfo+'Words (approx.): '+(text.trim().match(/\S+/g)||[]).length+' · '+text.split(/\r?\n/).length+' lines\n\nKey excerpts\n'+chosen.map(x=>'• '+x.s).join('\n')+(terms.length?'\n\nFrequent terms: '+terms.map(x=>x[0]).join(', '):'')+'\n\nExtractive summary: excerpts are selected from the file, not generated by an LLM.';
  }
  const query=[...new Set(fileWords(question))].slice(0,48);const matches=segments.map((s,i)=>{const segmentWords=new Set(fileWords(s));return {s,i,score:query.filter(w=>segmentWords.has(w)).length}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,5);
  return header+'\n'+jsonInfo+(matches.length?'Relevant passages\n'+matches.map(m=>'• '+m.s).join('\n')+'\n\nThese are matching excerpts, not a generated answer.':'No matching passage found. Try a more specific keyword from the file or select Summary.');
}

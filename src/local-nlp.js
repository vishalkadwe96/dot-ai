// Browser-local NLP utilities. Outputs quote source text rather than generated answers.
const STOP=new Set(('a an the is are was were be been being am to of and or in on for with from by as at it this that these those he she they we you i me my your their our them us its which what who where when why how can could would should does do did not will has have had about into over under than then also up out if so but some any each all there here please tell explain ka ke ki hai hain kya aur se mein ko par ek ye').split(' '));
function nlpTokens(text){return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).map(w=>w.length>4&&w.endsWith('s')?w.slice(0,-1):w).filter(w=>w.length>1&&!STOP.has(w))}
function passages(text){
 const out=[];text.split(/\r?\n/).forEach((line,no)=>{
  if(!line.trim())return;
  const parts=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'sentence'}).segment(line),x=>x.segment):line.split(/(?<=[.!?।])\s+/u);
  for(const part of parts){const t=part.trim();if(!t)continue;for(let i=0;i<t.length;i+=900)out.push({text:t.slice(i,i+900).trim(),line:no+1,index:out.length})}
 });
 return out;
}
export function documentQA(text,question){
 const terms=[...new Set(nlpTokens(question))];if(!terms.length)return 'Please ask a more specific question containing relevant words.';
 const rows=passages(text), docs=rows.map(r=>new Set(nlpTokens(r.text))),df=new Map();
 for(const t of terms)df.set(t,docs.reduce((n,d)=>n+(d.has(t)?1:0),0));
 const matches=rows.map((r,i)=>{
  const hits=terms.filter(t=>docs[i].has(t));const score=hits.reduce((n,t)=>n+Math.log(1+(rows.length+1)/(1+df.get(t))),0)*(1+hits.length/terms.length);
  return {...r,score,hits:hits.length};
 }).filter(r=>r.hits>0).sort((a,b)=>b.score-a.score||a.index-b.index);
 if(!matches.length)return 'No matching evidence was found in the supplied text. Try a different question or provide more relevant source text.';
 return 'Relevant evidence from your document (not a generated answer):\n\n'+matches.slice(0,4).map((r,i)=>(i+1)+'. [Line '+r.line+'] '+r.text).join('\n\n');
}
export function smartSummary(text,limit=5){
 const rows=passages(text);if(!rows.length)return 'Provide source text to summarize.';
 const words=new Map();for(const r of rows)for(const t of new Set(nlpTokens(r.text)))words.set(t,(words.get(t)||0)+1);
 const ranked=rows.map(r=>{const toks=nlpTokens(r.text);const score=[...new Set(toks)].reduce((n,t)=>n+(words.get(t)||0),0)/Math.sqrt(Math.max(toks.length,1))+(r.index===0?0.5:0);return{...r,score}});
 const selected=ranked.sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,Math.min(Math.max(Number(limit)||5,1),8)).sort((a,b)=>a.index-b.index);
 return 'Key source sentences ('+selected.length+' of '+rows.length+'):\n\n'+selected.map(r=>'• '+r.text+' [Line '+r.line+']').join('\n\n');
}
export function extractActions(text){
 const rows=passages(text);const patterns=/\b(?:action item|to-?do|please|must|needs? to|should|will|responsible for|assigned to|agreed to|due by|deadline|follow up|task|remind|make sure|let's)\b|^(?:[-*•]\s*|\d+\.\s*)?(?:send|review|prepare|create|update|schedule|confirm|complete|finish|check|share|submit|contact|draft|fix|test|deliver|publish|book|call|email|approve|write|collect|organize|design|build|add)\b/i;
 const selected=rows.filter(r=>patterns.test(r.text)&&!/\b(?:no action required|no further action|already completed|already done|not required)\b/i.test(r.text)).slice(0,30);
 if(!selected.length)return 'No explicit action items detected. Try notes with clear task or commitment wording.';
 return 'Candidate action items (review before assigning):\n\n'+selected.map(r=>'☐ '+r.text+' [Line '+r.line+']').join('\n\n')+'\n\nOwners and deadlines are included only when stated in the source; none are invented.';
}

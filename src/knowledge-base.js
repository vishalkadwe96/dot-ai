// Private browser-only FAQ data. No network calls and no model inference.
const KB_ENTRY_LIMIT=50;
const KB_QUESTION_LIMIT=180;
const KB_ANSWER_LIMIT=1600;
const KB_ALIAS_LIMIT=220;
const kbModes=new Set(['auto','only','off']);
const kbStopWords=new Set(('a an the what whats which who whom where when why how is are was were be been being your you our ours my mine me i we us can could would should please tell give explain about for of on in at to do does did have has had there it its this that these those and or but will kya kaise kaisa kitna kitni kab kaha kahan aap mere mujhe apka aapka apki aapki hai hain ka ke ki ko se par mein me batao क्या कैसे कैसा कितनी कितना कब कहाँ कहां आप आपका आपकी आपके मुझे मेरा मेरी मेरे में पर का की के को से है हैं बताएं बताइए').split(' '));
function kbNormalize(value){
 return String(value??'').normalize('NFKC').toLowerCase().replace(/[\u2018\u2019']/g,'').replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim();
}
function kbTokens(value){return new Set(kbNormalize(value).split(' ').filter(x=>x&&!kbStopWords.has(x)))}
function kbAliases(value){return String(value??'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean).slice(0,12)}
function kbCleanEntry(raw){
 if(!raw||typeof raw!=='object')return null;
 const id=typeof raw.id==='string'&&/^[a-z0-9_-]{1,80}$/i.test(raw.id)?raw.id:'';
 const question=typeof raw.question==='string'?raw.question.trim().slice(0,KB_QUESTION_LIMIT):'';
 const answer=typeof raw.answer==='string'?raw.answer.trim().slice(0,KB_ANSWER_LIMIT):'';
 const aliases=Array.isArray(raw.aliases)?raw.aliases.map(x=>String(x).trim()).join(', ').slice(0,KB_ALIAS_LIMIT):typeof raw.aliases==='string'?raw.aliases.slice(0,KB_ALIAS_LIMIT):'';
 return id&&kbNormalize(question)&&answer?{id,question,answer,aliases}:null;
}
function kbCleanState(value){
 const mode=kbModes.has(value?.mode)?value.mode:'auto';
 const entries=[];const ids=new Set(),questions=new Set();
 for(const row of Array.isArray(value?.entries)?value.entries.slice(0,KB_ENTRY_LIMIT):[]){
  const item=kbCleanEntry(row);if(!item||ids.has(item.id)||questions.has(kbNormalize(item.question)))continue;
  entries.push(item);ids.add(item.id);questions.add(kbNormalize(item.question));
 }
 return {mode,entries};
}
function kbEntryForInput(entries,{id,question,answer,aliases=''}){
 const q=String(question??'').trim(),a=String(answer??'').trim(),alt=String(aliases??'').trim();
 if(!kbNormalize(q)||!a)return {error:'Enter both a question and its approved answer.'};
 if(q.length>KB_QUESTION_LIMIT||a.length>KB_ANSWER_LIMIT||alt.length>KB_ALIAS_LIMIT)return {error:'Question, answer or keywords exceeds the length limit.'};
 const cleanId=typeof id==='string'&&/^[a-z0-9_-]{1,80}$/i.test(id)?id:'';
 if(!cleanId)return {error:'Entry identifier is invalid.'};
 if(entries.some(e=>e.id!==cleanId&&kbNormalize(e.question)===kbNormalize(q)))return {error:'A matching question already exists. Edit that entry instead.'};
 if(!entries.some(e=>e.id===cleanId)&&entries.length>=KB_ENTRY_LIMIT)return {error:'The local FAQ limit is 50 entries.'};
 return {entry:{id:cleanId,question:q,answer:a,aliases:alt}};
}
function kbFindMatch(query,entries){
 const normalized=kbNormalize(query),queryTokens=kbTokens(query);
 if(!normalized||!entries.length)return null;
 const scored=[];
 for(const raw of entries){
  const entry=kbCleanEntry(raw);if(!entry)continue;
  let best=0,kind='';
  for(const phrase of [entry.question,...kbAliases(entry.aliases)]){
   const p=kbNormalize(phrase);if(!p)continue;
   if(p===normalized){const exact=phrase===entry.question?3:2.9;if(exact>best){best=exact;kind='exact'}continue}
   const tokens=kbTokens(phrase);
   const overlap=[...queryTokens].filter(x=>tokens.has(x)).length;
   if(overlap<2||!tokens.size||!queryTokens.size)continue;
   // Important: require coverage in both directions. One generic keyword is
   // never enough to answer a longer, potentially unrelated business question.
   const coverage=overlap/tokens.size,precision=overlap/queryTokens.size;
   if(coverage<.65||precision<.65)continue;
   const negations=['not','no','never','cannot','cant','dont','doesnt','without','नहीं','मत','बिना','nahi','nhi','mat'];
   if(negations.some(x=>queryTokens.has(x)!==tokens.has(x)))continue;
   const rating=(2*coverage*precision)/(coverage+precision);
   if(rating>best){best=rating;kind='keyword'}
  }
  if(best)scored.push({entry,score:best,kind});
 }
 scored.sort((a,b)=>b.score-a.score);
 if(!scored.length)return null;
 // Ambiguous matches are not guesses; the user can add a more specific FAQ.
 if(scored.length>1&&scored[0].score-scored[1].score<.12)return null;
 return scored[0];
}
function kbSearch(query,entries){
 const normalized=kbNormalize(query);
 if(!normalized)return [...entries];
 const tokens=normalized.split(' ').filter(Boolean);
 return entries.filter(entry=>{
  const hay=kbNormalize([entry.question,entry.answer,entry.aliases].join(' '));
  return tokens.every(t=>hay.includes(t));
 });
}
function kbRouteReply(query,state){
 if(state.mode==='off')return null;
 const match=kbFindMatch(query,state.entries);
 if(match)return {text:match.entry.answer+'\n\nSource: Saved business FAQ · '+match.entry.question,entry:match.entry,match:match.kind};
 if(state.mode==='only')return {text:"I couldn’t find a verified answer in your saved business FAQs. Add an approved answer in the Business Knowledge Base, or turn off FAQ-only mode to use normal chat. This question was not sent to an external model.",entry:null,match:'none'};
 return null;
}

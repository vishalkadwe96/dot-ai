// Lightweight local ranking: no network, model downloads, hidden data, or AI keys.
const promptCatalog = [
  {topic:'business', terms:['business','customer','support','automation','company','व्यापार','बिजनेस'], prompts:['How can AI help my business?','How to build a chatbot website','Give me a Python project idea']},
  {topic:'ml', terms:['ml','machine','learning','ai','model','supervised','unsupervised','algorithm','मशीन','लर्निंग'], prompts:['Explain machine learning','Difference between AI and ML','Explain movie genre classification','Explain credit card fraud detection']},
  {topic:'python',terms:['python','coding','code','programming','project','portfolio','pandas','पाइथन','प्रोजेक्ट'],prompts:['Give me a Python project idea','Explain movie genre classification','Explain credit card fraud detection','How to build a chatbot website']},
  {topic:'genre',terms:['movie','film','genre','nlp','text','classification','tfidf','tf-idf','मूवी'],prompts:['Explain movie genre classification','Give me a Python project idea','Learn artificial intelligence','How to build a chatbot website']},
  {topic:'fraud',terms:['fraud','credit','card','transaction','anomaly','risk','detection','फ्रॉड'],prompts:['Explain credit card fraud detection','ML algorithms basics','Give me a Python project idea']},
  {topic:'web',terms:['chatbot','website','web','frontend','backend','html','css','javascript','api','वेबसाइट'],prompts:['How to build a chatbot website','Connect API to frontend','How can AI help my business?','Give me a Python project idea']},
  {topic:'about',terms:['dot','naive','bayes','classifier','work','capabilities'],prompts:['How do you work?','What model do you use?','Explain machine learning']}
];
function suggestPrompts(draft,history=[]){
  const norm=t=>String(t||'').toLowerCase().trim().replace(/[?!.,]+$/,'');
  const typed=norm(draft);
  const previous=history.filter(m=>m.role==='user'&&!m.pending&&typeof m.text==='string').slice(-8);
  const recent=norm(previous.at(-1)?.text);
  if(!typed&&!recent)return [];
  const tokens=text=>text.match(/[\p{L}\p{M}\p{N}]+/gu)||[];
  const words=tokens(typed), contextWords=tokens(recent);
  const ranked=promptCatalog.map(({terms,prompts},index)=>{
    const score=terms.reduce((n,t)=>n+(words.some(w=>w===t||(w.length>=3&&t.startsWith(w)))?5:0)+(contextWords.includes(t)?1:0),0)
      + (typed.length>=2&&prompts.some(p=>norm(p).includes(typed))?8:0);
    return {score,index,prompts};
  }).sort((a,b)=>b.score-a.score||a.index-b.index);
  // Do not suggest unrelated templates while someone is typing an unknown topic.
  if(typed&&ranked[0].score===0)return [];
  const asked=new Set(previous.map(m=>norm(m.text)));
  const result=[], seen=new Set();
  for(const entry of ranked){
    for(const prompt of entry.prompts){
      const key=norm(prompt);
      if(key===typed||asked.has(key)||seen.has(key))continue;
      seen.add(key);result.push(prompt);
      if(result.length===3)return result;
    }
  }
  return result;
}

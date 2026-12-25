// The browser exposes installed voices, not guaranteed gender metadata.
// Assign distinct compatible speakers where possible. Styles remain distinct
// even when a device only offers one speaker.
const voicePresets = {
  danish:{label:'Alex',gender:'masculine',pitch:0.72,rate:0.90,preferred:['ravi','david','daniel','mark','rishi','aaron','male']},
  second:{label:'Ethan',gender:'masculine',pitch:0.94,rate:1.12,preferred:['mark','daniel','rishi','david','ravi','aaron','male']},
  third:{label:'Olivia',gender:'feminine',pitch:1.13,rate:0.92,preferred:['heera','zira','samantha','hazel','neerja','veena','aria','female']},
  fourth:{label:'Emma',gender:'feminine',pitch:1.36,rate:1.08,preferred:['neerja','veena','aria','hazel','samantha','zira','heera','female']}
};
function voiceIdentity(v){return v.voiceURI||v.name+'|'+v.lang}
function voiceNameMatches(name,word){return word==='male'?/\bmale\b/.test(name)&&!name.includes('female'):name.includes(word)}
function voiceAssignments(voices,language){
 const lang=language.toLowerCase(),prefix=lang.split('-')[0];
 const unique=new Map();
 for(const v of voices)if(String(v.lang).toLowerCase().split('-')[0]===prefix)unique.set(voiceIdentity(v),v);
 const pool=[...unique.values()],used=new Set(),result={};
 for(const [id,preset] of Object.entries(voicePresets)){
  const ranked=pool.map(v=>{
   const name=String(v.name).toLowerCase();
   const match=preset.preferred.findIndex(s=>voiceNameMatches(name,s));
   const opposite=Object.values(voicePresets).filter(p=>p.gender!==preset.gender).some(p=>p.preferred.some(s=>voiceNameMatches(name,s)));
   const score=(match<0?0:100-match)+(opposite?-90:0)+(v.localService?8:0)+(String(v.lang).toLowerCase()===lang?5:0);
   return {v,score,known:match>=0,opposite}
  }).sort((a,b)=>b.score-a.score||voiceIdentity(a.v).localeCompare(voiceIdentity(b.v)));
  const freshKnown=ranked.find(x=>x.known&&!used.has(voiceIdentity(x.v)));
  const freshUnknown=ranked.find(x=>!x.opposite&&!used.has(voiceIdentity(x.v)));
  const known=ranked.find(x=>x.known);
  const pick=freshKnown||freshUnknown||known||ranked.find(x=>!used.has(voiceIdentity(x.v)))||ranked[0];
  if(pick){used.add(voiceIdentity(pick.v));result[id]={voice:pick.v,known:pick.known}}else result[id]={voice:null,known:false};
 }
 for(const item of Object.values(result))item.shared=Boolean(item.voice&&Object.values(result).filter(x=>x.voice&&voiceIdentity(x.voice)===voiceIdentity(item.voice)).length>1);
 return result;
}
function selectPresetVoice(voices,language,id){return voiceAssignments(voices,language)[voicePresets[id]?id:'danish'].voice}

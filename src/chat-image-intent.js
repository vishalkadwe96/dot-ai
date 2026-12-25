// Route only explicit creation requests, not informational image questions.
function imagePromptFromMessage(message,lastPrompt=''){
 const q=String(message||'').trim();
 if(!q||/^(?:how|what|why|explain|tell me how|can i |where|when|guide|tutorial)\b/i.test(q)||/^(?:कैसे|क्या|क्यों|समझाओ)/u.test(q))return null;
 if(/^(?:generate|create|make|draw)\s+(?:another|one more)(?:\s+(?:image|picture|photo))?[.!?]*$/i.test(q)||/^(?:aur|ek aur)\s+(?:image|photo|picture)(?:\s+(?:banao|bana do|generate karo))?[.!?]*$/i.test(q)){
   return lastPrompt?lastPrompt.slice(0,520)+', alternative composition and perspective':null;
 }
 let match=q.match(/^(?:(?:ok(?:ay)?|hey|hi|dot|please|can you|could you|just|ab|yaar)\s+[,:-]?\s*)*(?:create|generate|make|design|render)\s+(?:me\s+)?(?:(?:a|an|one|another|new)\s+)*(?:ai\s+)?(?:image|picture|photo|photograph|illustration|artwork)\s*(?:of|from|for|showing|with|:)?\s+(.+)$/i);
 if(match)return match[1].trim().slice(0,600)||null;
 match=q.match(/^(?:please\s+)?draw\s+(?:me\s+)?(?!(?:(?:a|an|the|some)\s+)?(?:conclusion|comparison|inference|distinction|parallel|line between|attention|flowchart|diagram)s?\b)(.+)$/i);if(match)return match[1].trim().slice(0,600)||null;
 match=q.match(/^(.+?)\s+(?:ki|ka|ke)\s+(?:image|photo|picture|tasveer)\s+(?:banao|bana do|bana|generate karo|create karo)\b/i);if(match)return match[1].trim().replace(/^ek\s+/i,'').slice(0,600)||null;
 match=q.match(/^(?:image|photo|picture)\s+(?:banao|bana do|generate karo|create karo)\s*[:,-]?\s+(.+)$/i);if(match)return match[1].trim().slice(0,600)||null;
 match=q.match(/^(.+?)\s*(?:की|का|के)\s*(?:फोटो|तस्वीर|इमेज|चित्र)\s*(?:बनाओ|बना दो|जेनरेट करो|बनाएं)/u);if(match)return match[1].trim().slice(0,600)||null;
 return null;
}

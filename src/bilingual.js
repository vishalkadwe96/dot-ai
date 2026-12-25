// Small bilingual intent dictionary; this is still a limited educational demo.
const bilingualTopics = [
  {
    label: 'deep',
    terms: [
      'deep learning',
      'डीप लर्निंग',
      'डीप लर्निग',
      'deep neural',
      'neural network',
      'न्यूरल नेटवर्क',
      'deep learn',
    ],
  },
  {
    label: 'genre',
    terms: [
      'movie genre',
      'film genre',
      'movie classification',
      'genre classification',
      'मूवी जॉनर',
      'फिल्म शैली',
      'मूवी क्लासिफिकेशन',
      'मूवी जेनर',
    ],
  },
  {
    label: 'fraud',
    terms: ['fraud detection', 'credit card', 'फ्रॉड', 'धोखाधड़ी', 'क्रेडिट कार्ड', 'फ्रॉड डिटेक्शन'],
  },
  {
    label: 'web',
    terms: [
      'website',
      'chatbot',
      'backend',
      'frontend',
      'वेबसाइट',
      'वेब साइट',
      'चैटबॉट',
      'चैट बॉट',
      'बैकएंड',
      'फ्रंटएंड',
      'एपीआई',
      'वेब डिजाइन',
    ],
  },
  {
    label: 'business',
    terms: [
      'business',
      'customer support',
      'automation',
      'company',
      'बिजनेस',
      'बिज़नेस',
      'व्यापार',
      'ग्राहक',
      'ऑटोमेशन',
      'कारोबार',
    ],
  },
  {
    label: 'python',
    terms: [
      'python project',
      'project idea',
      'coding project',
      'पाइथन',
      'पायथन',
      'पाइथॉन',
      'प्रोजेक्ट',
      'कोडिंग',
      'परियोजना',
    ],
  },
  {
    label: 'ml',
    terms: [
      'machine learning',
      'मशीन लर्निंग',
      'मशीन लर्निग',
      'मशीन लर्निंग क्या',
      'मशीन सीखना',
      'आर्टिफिशियल इंटेलिजेंस',
      'artificial intelligence',
      'supervised learning',
      'unsupervised learning',
      'एमएल',
      'ml',
      'ai',
      'एआई',
    ],
  },
  {
    label: 'about',
    terms: [
      'how do you work',
      'what model',
      'who are you',
      'तुम कौन',
      'आप कौन',
      'कैसे काम',
      'तुम क्या',
      'कौन सा मॉडल',
      'tum kaun',
      'kaise kaam',
    ],
  },
  { label: 'thanks', terms: ['thank you', 'thanks', 'धन्यवाद', 'शुक्रिया', 'shukriya', 'dhanyavad'] },
  {
    label: 'greeting',
    terms: [
      'hello',
      'hey',
      'hi',
      'hii',
      'namaste',
      'kaise ho',
      'kaisi ho',
      'कैसे हो',
      'कैसी हो',
      'हेलो',
      'हैलो',
      'हाय',
      'नमस्ते',
      'कैसे हैं',
    ],
  },
];
const hindiReplies = {
  deep: 'मशीन लर्निंग में कंप्यूटर डेटा से पैटर्न सीखकर अनुमान लगाता है। डीप लर्निंग मशीन लर्निंग की एक शाखा है, जिसमें कई परतों वाले न्यूरल नेटवर्क इस्तेमाल होते हैं।\n\nउदाहरण: सामान्य मशीन लर्निंग से धोखाधड़ी का पता लगाया जा सकता है, जबकि डीप लर्निंग तस्वीर पहचानने, आवाज़ समझने और भाषा मॉडल बनाने में उपयोगी है। डीप लर्निंग को अक्सर अधिक डेटा और गणना की जरूरत होती है।',
  greeting:
    'नमस्ते! मैं ठीक हूँ। आप कैसे हैं? मैं डॉट AI हूँ। आप मशीन लर्निंग, डीप लर्निंग, पायथन प्रोजेक्ट, बिज़नेस AI या वेबसाइट के बारे में पूछ सकते हैं।',
  ml: 'मशीन लर्निंग AI की एक शाखा है जिसमें कंप्यूटर उदाहरणों और डेटा से पैटर्न सीखता है।\n\n• सुपरवाइज्ड लर्निंग: लेबल वाले डेटा से सीखना।\n• अनसुपरवाइज्ड लर्निंग: डेटा में समूह और पैटर्न खोजना।\n• रिइन्फोर्समेंट लर्निंग: प्रतिक्रिया और पुरस्कार से सीखना।\n\nशुरुआत के लिए पायथन, पांडास और scikit-learn का अभ्यास करें।',
  python:
    'पायथन में एक मूवी रिकमेंडेशन वेबसाइट बनाइए।\n\nपहले फिल्मों के नाम, शैली और विवरण का डेटा जुटाएँ। फिर पांडास से डेटा साफ करें, TF-IDF से टेक्स्ट की विशेषताएँ निकालें और कोसाइन समानता से मिलती-जुलती फिल्में सुझाएँ। अंत में वेबसाइट और बैकएंड जोड़ें।',
  genre:
    'मूवी जॉनर क्लासिफिकेशन में फिल्म के विवरण से उसकी शैली का अनुमान लगाया जाता है। डेटा तैयार करें, टेक्स्ट साफ करें, TF-IDF निकालें और लॉजिस्टिक रिग्रेशन या नाइव बेयस मॉडल प्रशिक्षित करें। फिर सटीकता और F1 स्कोर जाँचें।',
  fraud:
    'क्रेडिट कार्ड फ्रॉड डिटेक्शन लेनदेन के पैटर्न की मदद से संदिग्ध गतिविधि पहचानता है। धोखाधड़ी के मामले कम होने के कारण केवल सटीकता पर्याप्त नहीं है। प्रिसीजन, रिकॉल और F1 स्कोर भी देखें।',
  web: 'चैटबॉट वेबसाइट के तीन मुख्य हिस्से होते हैं: फ्रंटएंड, बैकएंड और AI मॉडल। फ्रंटएंड में इंटरफेस, बैकएंड में सुरक्षित API और मॉडल में जवाब देने की क्षमता रखें। API की को कभी ब्राउज़र में न डालें।',
  business:
    'AI व्यवसाय में ग्राहकों के सामान्य प्रश्नों के जवाब, ग्राहक सहायता और बार-बार होने वाले कामों को सरल बनाने में मदद कर सकता है। शुरुआत एक स्पष्ट काम से करें, भरोसेमंद जानकारी जोड़ें और निजी डेटा सुरक्षित रखें।',
  about:
    'मैं डॉट AI का सीमित डेमो मॉडल हूँ। मैं कुछ चुने हुए विषयों पर पहले से तैयार जवाब देता हूँ। असली जनरेटिव AI मॉडल जोड़ने पर खुले प्रश्नों के बेहतर जवाब दे सकूँगा।',
  thanks: 'आपका स्वागत है! आप कोई और सवाल पूछ सकते हैं।',
};
const deepEnglish =
  'Machine learning teaches a computer to find patterns in data. Deep learning is a subset of machine learning that uses multi-layer neural networks. Traditional ML is useful for structured prediction; deep learning often excels at images, speech and language but generally needs more data and computing power.';
function bilingualTopic(message) {
  const normalized = String(message)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
  const padded = ' ' + normalized + ' ';
  let best = null;
  for (const topic of bilingualTopics) {
    let score = 0;
    for (const term of topic.terms)
      if (padded.includes(' ' + term + ' '))
        score = Math.max(score, term.split(' ').length * 5 + term.length / 20);
    if (score > (best?.score || 0)) best = { label: topic.label, score };
  }
  // "machine learning and deep learning" should explain both.
  if (/deep learning|डीप लर्निंग|डीप लर्निग/i.test(normalized)) return 'deep';
  return best?.label || null;
}
const hinglishReplies = {
  ml: 'Machine learning AI ki ek branch hai jisme computer data se patterns seekhta hai. Teen main types: supervised, unsupervised aur reinforcement learning.',
  deep: 'Deep learning, machine learning ka ek part hai jo kai layers wale neural networks use karta hai. Images, speech aur language me ye kaafi strong hai, par zyada data aur compute chahiye.',
  python:
    'Ek movie recommendation website banao: pandas se data clean karo, TF-IDF features nikalo aur cosine similarity se milti-julti movies suggest karo.',
  greeting:
    'Hello! Main Dot AI hoon. Machine learning, deep learning, Python project ya chatbot website ke baare me poochh sakte ho.',
  about: 'Main Dot AI ka limited demo model hoon, kuch chune hue topics par hi jawab deta hoon.',
  thanks: 'Welcome! Aur kuch poochhna ho to batao.',
};
const hinglishPattern = /\b(kya|kaise|kaisa|kaun|hai|hain|batao|samjhao|mujhe|tum|aap|karo|shukriya)\b/i;
function bilingualAnswer(message, lang) {
  const label = bilingualTopic(message);
  if (label === 'deep') return lang === 'hi-IN' ? hindiReplies.deep : deepEnglish;
  if (lang !== 'hi-IN' && hinglishPattern.test(message) && hinglishReplies[label])
    return hinglishReplies[label];
  if (lang === 'hi-IN')
    return (
      hindiReplies[label] ||
      'माफ़ कीजिए, मुझे इसका जवाब नहीं पता। आप मशीन लर्निंग, डीप लर्निंग, पायथन प्रोजेक्ट, बिज़नेस AI या चैटबॉट वेबसाइट के बारे में पूछ सकते हैं।'
    );
  return (
    intents.find((x) => x.label === label)?.reply ||
    "Sorry, I don't know that in demo mode. Ask me about machine learning, deep learning, Python project ideas, business AI or chatbot websites."
  );
}

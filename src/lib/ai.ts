import type { MemoryLang, Settings, UiLang } from './types';
import { SARVAM_LANG, langLabel } from './i18n';

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models';

/* ------------------------------------------------------------------ */
/* Built-in, zero-key follow-up engine (multi-language)                */
/* ------------------------------------------------------------------ */
interface Rule { keys: string[]; q: Record<UiLang, string[]> }
const RULES: Rule[] = [
  {
    keys: ['recipe', 'cook', 'food', 'kitchen', 'rice', 'pakhala', 'dal', 'ରୋଷେଇ', 'ପଖାଳ', 'ଭାତ', 'खाना', 'पकवान', 'रसोई', 'अचार', 'ಅಡುಗೆ', 'ಊಟ', 'ಕಾಫಿ', 'coffee', 'dosa'],
    q: {
      en: ['Which ingredient made it taste like home — and where did you buy it?', 'Who taught you to make it, and what mistake did you make the first time?'],
      or: ['କେଉଁ ଜିନିଷ ପାଇଁ ଏହାର ସ୍ୱାଦ ଘର ଭଳି ଲାଗେ? କେଉଁଠୁ କିଣୁଥିଲେ?', 'ଏହା କିଏ ଶିଖାଇଲେ? ପ୍ରଥମ ଥର କ\'ଣ ଭୁଲ ହୋଇଥିଲା?'],
      hi: ['किस चीज़ से इसमें घर जैसा स्वाद आता था — और वह कहाँ से लाते थे?', 'यह बनाना किसने सिखाया, और पहली बार क्या गलती हुई?'],
      kn: ['ಯಾವ ಪದಾರ್ಥದಿಂದ ಅದಕ್ಕೆ ಮನೆಯ ರುಚಿ ಬರುತ್ತಿತ್ತು — ಅದನ್ನು ಎಲ್ಲಿ ಕೊಳ್ಳುತ್ತಿದ್ದಿರಿ?', 'ಇದನ್ನು ಮಾಡಲು ಯಾರು ಕಲಿಸಿದರು, ಮೊದಲ ಬಾರಿ ಏನು ತಪ್ಪಾಯಿತು?'],
    },
  },
  {
    keys: ['rain', 'monsoon', 'flood', 'storm', 'ବର୍ଷା', 'बारिश', 'बरसात', 'ಮಳೆ'],
    q: {
      en: ['What did the children do when the rain would not stop?', 'Do you remember a year the rains changed everything?'],
      or: ['ବର୍ଷା ନ ଛାଡ଼ିଲେ ପିଲାମାନେ କ\'ଣ କରୁଥିଲେ?', 'କେଉଁ ବର୍ଷର ବର୍ଷା ସବୁକିଛି ବଦଳାଇ ଦେଇଥିଲା?'],
      hi: ['जब बारिश रुकती नहीं थी तो बच्चे क्या करते थे?', 'कोई ऐसा साल याद है जब बारिश ने सब बदल दिया?'],
      kn: ['ಮಳೆ ನಿಲ್ಲದಿದ್ದಾಗ ಮಕ್ಕಳು ಏನು ಮಾಡುತ್ತಿದ್ದರು?', 'ಮಳೆ ಎಲ್ಲವನ್ನೂ ಬದಲಿಸಿದ ವರ್ಷ ನೆನಪಿದೆಯೇ?'],
    },
  },
  {
    keys: ['train', 'bus', 'journey', 'travel', 'station', 'cycle', 'रेल', 'गाड़ी', 'यात्रा', 'स्टेशन', 'ଟ୍ରେନ', 'ଯାତ୍ରା', 'ರೈಲು', 'ಪ್ರಯಾಣ', 'ಬಸ್'],
    q: {
      en: ['Who were you travelling to see, and what did you carry with you?', 'What did that journey teach you that you still remember?'],
      or: ['କାହାକୁ ଦେଖିବାକୁ ଯାଉଥିଲେ, ସାଙ୍ଗରେ କ\'ଣ ନେଇଥିଲେ?', 'ସେହି ଯାତ୍ରା ଆପଣଙ୍କୁ କ\'ଣ ଶିଖାଇଲା?'],
      hi: ['आप किससे मिलने जा रहे थे, और साथ क्या ले गए थे?', 'उस सफ़र ने आपको क्या सिखाया जो आज भी याद है?'],
      kn: ['ಯಾರನ್ನು ನೋಡಲು ಹೋಗುತ್ತಿದ್ದಿರಿ, ಜೊತೆಗೆ ಏನು ತೆಗೆದುಕೊಂಡು ಹೋಗಿದ್ದಿರಿ?', 'ಆ ಪ್ರಯಾಣ ನಿಮಗೆ ಏನು ಕಲಿಸಿತು?'],
    },
  },
  {
    keys: ['wedding', 'marriage', 'married', 'bride', 'शादी', 'विवाह', 'ବାହାଘର', 'ବିବାହ', 'ಮದುವೆ'],
    q: {
      en: ['What did you wear that day, and who dressed you?', 'What was the first thing you said to each other?'],
      or: ['ସେଦିନ କ\'ଣ ପିନ୍ଧିଥିଲେ, କିଏ ସଜାଇଥିଲା?', 'ପରସ୍ପରକୁ ପ୍ରଥମେ କ\'ଣ କହିଥିଲେ?'],
      hi: ['उस दिन आपने क्या पहना था, और किसने सजाया था?', 'आपने एक-दूसरे से सबसे पहले क्या कहा था?'],
      kn: ['ಆ ದಿನ ನೀವು ಏನು ಧರಿಸಿದ್ದಿರಿ, ಯಾರು ಅಲಂಕರಿಸಿದರು?', 'ಪರಸ್ಪರ ಮೊದಲು ಏನು ಮಾತನಾಡಿದಿರಿ?'],
    },
  },
  {
    keys: ['festival', 'puja', 'diwali', 'raja', 'rath', 'dussehra', 'ugadi', 'holi', 'ପର୍ବ', 'ରଥ', 'ରଜ', 'त्योहार', 'दिवाली', 'होली', 'ಹಬ್ಬ', 'ಯುಗಾದಿ', 'ದಸರಾ'],
    q: {
      en: ['What was cooked only on that festival day?', 'Which song or ritual from that festival do you wish we still did?'],
      or: ['କେବଳ ସେହି ପର୍ବ ଦିନ କ\'ଣ ରନ୍ଧା ହେଉଥିଲା?', 'ସେହି ପର୍ବର କେଉଁ ଗୀତ ବା ନୀତି ଆମେ ଏବେ ବି କରନ୍ତୁ ବୋଲି ଚାହାଁନ୍ତି?'],
      hi: ['सिर्फ़ उसी त्योहार के दिन क्या बनता था?', 'उस त्योहार का कौन सा गीत या रस्म आप चाहेंगे कि हम आज भी निभाएँ?'],
      kn: ['ಆ ಹಬ್ಬದ ದಿನ ಮಾತ್ರ ಏನು ಅಡುಗೆ ಮಾಡುತ್ತಿದ್ದರು?', 'ಆ ಹಬ್ಬದ ಯಾವ ಹಾಡು ಅಥವಾ ಆಚರಣೆಯನ್ನು ನಾವು ಇನ್ನೂ ಮಾಡಬೇಕೆಂದು ಬಯಸುತ್ತೀರಿ?'],
    },
  },
  {
    keys: ['village', 'farm', 'field', 'pond', 'temple', 'market', 'गाँव', 'खेत', 'मंदिर', 'ଗାଁ', 'ପୋଖରୀ', 'ମନ୍ଦିର', 'ಊರು', 'ಹಳ್ಳಿ', 'ಕೆರೆ', 'ದೇವಸ್ಥಾನ'],
    q: {
      en: ['Who was the most memorable person in the village, and why?', 'If I walked there today, what would be gone that you remember?'],
      or: ['ଗାଁର ସବୁଠୁ ମନେରହିବା ଲୋକ କିଏ ଥିଲେ, କାହିଁକି?', 'ଆଜି ସେଠି ଗଲେ, ଆପଣ ମନେରଖିଥିବା କ\'ଣ ଆଉ ନାହିଁ?'],
      hi: ['गाँव का सबसे यादगार इंसान कौन था, और क्यों?', 'आज वहाँ जाऊँ तो आपकी याद की कौन सी चीज़ अब नहीं मिलेगी?'],
      kn: ['ಊರಿನಲ್ಲಿ ಅತ್ಯಂತ ನೆನಪಿನಲ್ಲಿ ಉಳಿದ ವ್ಯಕ್ತಿ ಯಾರು, ಏಕೆ?', 'ಇಂದು ಅಲ್ಲಿಗೆ ಹೋದರೆ, ನಿಮಗೆ ನೆನಪಿರುವ ಯಾವುದು ಇಲ್ಲವಾಗಿರುತ್ತದೆ?'],
    },
  },
  {
    keys: ['brass', 'lamp', 'box', 'saree', 'ring', 'gift', 'heirloom', 'keep', 'davara', 'ದವರ', 'ಹಿತ್ತಾಳೆ', 'ದೀಪ', 'पीतल', 'दीया', 'साड़ी', 'ପିତ୍ତଳ', 'ଦୀପ', 'ଶାଢ଼ୀ'],
    q: {
      en: ['Who should this object go to next, and what should they know about it?', 'Where was it kept, and when was it brought out?'],
      or: ['ଏହା ପରେ କାହା ପାଖକୁ ଯିବା ଉଚିତ, ସେମାନେ ଏହା ବିଷୟରେ କ\'ଣ ଜାଣିବା ଦରକାର?', 'ଏହା କେଉଁଠି ରଖାଯାଉଥିଲା, କେବେ ବାହାର କରାଯାଉଥିଲା?'],
      hi: ['यह चीज़ आगे किसके पास जानी चाहिए, और उन्हें इसके बारे में क्या पता होना चाहिए?', 'यह कहाँ रखी जाती थी, और कब निकाली जाती थी?'],
      kn: ['ಈ ವಸ್ತು ಮುಂದೆ ಯಾರಿಗೆ ಹೋಗಬೇಕು, ಅವರು ಇದರ ಬಗ್ಗೆ ಏನು ತಿಳಿಯಬೇಕು?', 'ಇದನ್ನು ಎಲ್ಲಿ ಇಡುತ್ತಿದ್ದರು, ಯಾವಾಗ ಹೊರತೆಗೆಯುತ್ತಿದ್ದರು?'],
    },
  },
  {
    keys: ['mother', 'father', 'amma', 'appa', 'maa', 'ma', 'baba', 'माँ', 'पिता', 'बाबूजी', 'ମା', 'ବାପା', 'ಅಮ್ಮ', 'ಅಪ್ಪ'],
    q: {
      en: ['What is one habit of theirs you still see in yourself?', 'What did they say to you that you have never forgotten?'],
      or: ['ସେମାନଙ୍କର କେଉଁ ଅଭ୍ୟାସ ଆପଣଙ୍କ ଭିତରେ ଏବେ ବି ଅଛି?', 'ସେମାନେ କହିଥିବା କେଉଁ କଥା କେବେ ଭୁଲିନାହାନ୍ତି?'],
      hi: ['उनकी कौन सी आदत आज भी आपमें दिखती है?', 'उन्होंने आपसे ऐसा क्या कहा जो आप कभी नहीं भूले?'],
      kn: ['ಅವರ ಯಾವ ಅಭ್ಯಾಸ ಇನ್ನೂ ನಿಮ್ಮಲ್ಲಿ ಕಾಣುತ್ತದೆ?', 'ಅವರು ಹೇಳಿದ ಯಾವ ಮಾತನ್ನು ನೀವು ಎಂದೂ ಮರೆತಿಲ್ಲ?'],
    },
  },
];

const GENERIC: Record<UiLang, string[]> = {
  en: ['Can you tell me more about that — who else was there?', 'How did that moment make you feel?', 'What would you want your great-grandchildren to learn from this?'],
  or: ['ଏ ବିଷୟରେ ଆଉ ଟିକେ କୁହନ୍ତୁ — ସେଠି ଆଉ କିଏ ଥିଲେ?', 'ସେ ମୁହୂର୍ତ୍ତରେ ଆପଣଙ୍କୁ କେମିତି ଲାଗିଥିଲା?', 'ଆପଣଙ୍କ ପରପିଢ଼ି ଏଥିରୁ କ\'ଣ ଶିଖନ୍ତୁ ବୋଲି ଚାହାଁନ୍ତି?'],
  hi: ['इसके बारे में और बताइए — वहाँ और कौन था?', 'उस पल आपको कैसा लगा था?', 'आप चाहेंगे कि आपकी आने वाली पीढ़ियाँ इससे क्या सीखें?'],
  kn: ['ಇದರ ಬಗ್ಗೆ ಇನ್ನಷ್ಟು ಹೇಳಿ — ಅಲ್ಲಿ ಇನ್ನೂ ಯಾರಿದ್ದರು?', 'ಆ ಕ್ಷಣ ನಿಮಗೆ ಹೇಗೆ ಅನ್ನಿಸಿತು?', 'ನಿಮ್ಮ ಮುಂದಿನ ತಲೆಮಾರು ಇದರಿಂದ ಏನು ಕಲಿಯಬೇಕು?'],
};

export function builtInFollowUps(text: string, lang: UiLang): string[] {
  const lower = text.toLowerCase();
  const hits = RULES.map((r) => ({ r, n: r.keys.filter((k) => lower.includes(k.toLowerCase())).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const out: string[] = [];
  for (const h of hits) out.push(...h.r.q[lang]);
  for (const g of GENERIC[lang]) if (out.length < 3) out.push(g);
  return Array.from(new Set(out)).slice(0, 3);
}

/* ------------------------------------------------------------------ */
/* Gemini (optional, user-supplied free key)                            */
/* ------------------------------------------------------------------ */
async function geminiText(s: Settings, prompt: string): Promise<string> {
  const res = await fetch(`${GEMINI}/${encodeURIComponent(s.geminiModel || 'gemini-2.5-flash')}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': s.geminiKey },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7 } }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const data = await res.json();
  return (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('');
}

export async function followUps(text: string, lang: UiLang, s: Settings): Promise<{ questions: string[]; source: 'gemini' | 'built-in'; note?: string }> {
  if (s.geminiKey && text.trim()) {
    try {
      const out = await geminiText(
        s,
        `You are Smriti, a warm, patient family-history interviewer talking to an Indian elder. Based on what they just said, ask exactly 3 short, gentle, specific follow-up questions that draw out sensory details, names, places and life lessons. Be culturally grounded and respectful. Write the questions in ${langLabel(lang)} (native script). Return ONLY a JSON array of 3 strings.\n\nWhat they said:\n"""${text.slice(0, 4000)}"""`,
      );
      const m = out.match(/\[[\s\S]*\]/);
      const arr = m ? (JSON.parse(m[0]) as unknown[]) : [];
      const qs = arr.filter((x): x is string => typeof x === 'string').slice(0, 3);
      if (qs.length) return { questions: qs, source: 'gemini' };
    } catch (e) {
      return { questions: builtInFollowUps(text, lang), source: 'built-in', note: `Gemini unavailable (${(e as Error).message}); used built-in interviewer.` };
    }
  }
  return { questions: builtInFollowUps(text, lang), source: 'built-in' };
}

export async function translateToEnglish(text: string, s: Settings): Promise<string> {
  return (await geminiText(s, `Translate this family memory faithfully into warm, simple English. Keep names and food words as they are. Return only the translation.\n\n${text}`)).trim();
}

export async function embed(text: string, s: Settings): Promise<number[]> {
  const res = await fetch(`${GEMINI}/gemini-embedding-001:embedContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': s.geminiKey },
    body: JSON.stringify({ content: { parts: [{ text: text.slice(0, 6000) }] }, outputDimensionality: 768 }),
  });
  if (!res.ok) throw new Error(`Gemini embeddings ${res.status}`);
  const data = await res.json();
  return data?.embedding?.values ?? [];
}

/* ------------------------------------------------------------------ */
/* Sarvam AI speech-to-text (optional, user-supplied key)               */
/* ------------------------------------------------------------------ */
export async function sarvamTranscribe(blob: Blob, lang: MemoryLang, s: Settings): Promise<string> {
  const fd = new FormData();
  const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
  fd.append('file', blob, `memory.${ext}`);
  fd.append('model', 'saarika:v2.5');
  fd.append('language_code', SARVAM_LANG[lang]);
  const res = await fetch('https://api.sarvam.ai/speech-to-text', {
    method: 'POST',
    headers: { 'api-subscription-key': s.sarvamKey },
    body: fd,
  });
  if (!res.ok) throw new Error(`Sarvam ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const data = await res.json();
  return (data?.transcript as string) ?? '';
}

import type { Generation, MemoryLang, UiLang } from './types';

export const UI_LANGS: { code: UiLang; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
];

export const MEMORY_LANGS: { code: MemoryLang; label: string; native: string; keeper?: boolean }[] = [
  ...UI_LANGS,
  { code: 'kui', label: 'Kui', native: 'Kui', keeper: true },
  { code: 'ho', label: 'Ho', native: 'Ho', keeper: true },
];

export const langLabel = (c: MemoryLang) => MEMORY_LANGS.find((l) => l.code === c)?.label ?? c;
export const langNative = (c: MemoryLang) => MEMORY_LANGS.find((l) => l.code === c)?.native ?? c;

/** BCP-47 codes for Web Speech / TTS. Endangered languages fall back to the regional script language. */
export const BCP47: Record<MemoryLang, string> = {
  en: 'en-IN', or: 'or-IN', hi: 'hi-IN', kn: 'kn-IN', kui: 'or-IN', ho: 'hi-IN',
};
/** Sarvam AI language codes. */
export const SARVAM_LANG: Record<MemoryLang, string> = {
  en: 'en-IN', or: 'od-IN', hi: 'hi-IN', kn: 'kn-IN', kui: 'unknown', ho: 'unknown',
};

type Dict = Record<string, string>;
const en: Dict = {
  tagline: 'Their voice. Their language. Forever in the family.',
  record: 'Record', vault: 'Family Vault', ask: 'Ask Grandma', memoir: 'Memoir', settings: 'Settings',
  tapToRecord: 'Tap to record', recording: 'Recording…', paused: 'Paused', pause: 'Pause', resume: 'Resume', stop: 'Stop & keep',
  discard: 'Record again', save: 'Save to family vault', saved: 'Saved to the family vault',
  speaker: 'Who is speaking?', relation: 'Relation (e.g. Dadi, Ajji, Nanaji)', title: 'Give this memory a title',
  generation: 'Generation', place: 'Place / village', photo: 'Add a talking photo', capsule: 'Seal as a time capsule',
  unlockOn: 'Opens on', consent: 'The speaker agreed to be recorded and shared with family',
  transcript: 'Transcript (edit freely)', translation: 'English translation (optional)',
  interviewer: 'Smriti asks', nextQ: 'Another question', followUps: 'Follow-up questions',
  getFollowUps: 'Suggest follow-ups', liveText: 'Live captions (browser)', sarvam: 'Transcribe with Sarvam AI',
  grandparents: 'Grandparents', parents: 'Parents', youth: 'Youth',
  micHelp: 'Allow the microphone when your phone asks. Speak slowly — there is no rush.',
  needConsent: 'Please confirm consent before saving.',
  topic: 'Topic',
};
const or: Dict = {
  tagline: 'ସେମାନଙ୍କ ସ୍ୱର। ସେମାନଙ୍କ ଭାଷା। ସବୁଦିନ ପରିବାରରେ।',
  record: 'ରେକର୍ଡ', vault: 'ପରିବାର ଭଣ୍ଡାର', ask: 'ଜେଜେମାଙ୍କୁ ପଚାର', memoir: 'ସ୍ମୃତିକଥା', settings: 'ସେଟିଂସ',
  tapToRecord: 'ରେକର୍ଡ କରିବାକୁ ଛୁଅଁନ୍ତୁ', recording: 'ରେକର୍ଡ ହେଉଛି…', paused: 'ଅଟକିଛି', pause: 'ଅଟକାନ୍ତୁ', resume: 'ପୁଣି ଆରମ୍ଭ', stop: 'ବନ୍ଦ କରି ରଖନ୍ତୁ',
  discard: 'ପୁଣି ରେକର୍ଡ', save: 'ପରିବାର ଭଣ୍ଡାରରେ ସଞ୍ଚୟ', saved: 'ପରିବାର ଭଣ୍ଡାରରେ ସଞ୍ଚୟ ହେଲା',
  speaker: 'କିଏ କହୁଛନ୍ତି?', relation: 'ସମ୍ପର୍କ (ଯେପରି ଜେଜେମା, ଆଈ)', title: 'ଏହି ସ୍ମୃତିର ନାମ',
  generation: 'ପିଢ଼ି', place: 'ସ୍ଥାନ / ଗାଁ', photo: 'ଫଟୋ ଯୋଡନ୍ତୁ', capsule: 'ସମୟ କ୍ୟାପସୁଲ ଭାବେ ବନ୍ଦ କରନ୍ତୁ',
  unlockOn: 'ଖୋଲିବ', consent: 'ବକ୍ତା ରେକର୍ଡ ଓ ପରିବାର ସହ ବାଣ୍ଟିବାକୁ ରାଜି',
  transcript: 'ଲିଖିତ ରୂପ', translation: 'ଇଂରାଜୀ ଅନୁବାଦ',
  interviewer: 'ସ୍ମୃତି ପଚାରୁଛି', nextQ: 'ଆଉ ଏକ ପ୍ରଶ୍ନ', followUps: 'ପରବର୍ତ୍ତୀ ପ୍ରଶ୍ନ',
  getFollowUps: 'ପ୍ରଶ୍ନ ସୁପାରିଶ', liveText: 'ଲାଇଭ୍ ଲେଖା', sarvam: 'Sarvam AI ରେ ଲେଖନ୍ତୁ',
  grandparents: 'ଜେଜେ-ଜେଜେମା', parents: 'ବାପା-ମା', youth: 'ଯୁବପିଢ଼ି',
  micHelp: 'ଫୋନ ପଚାରିଲେ ମାଇକ୍ ଅନୁମତି ଦିଅନ୍ତୁ। ଧୀରେ କୁହନ୍ତୁ।',
  needConsent: 'ସଞ୍ଚୟ ପୂର୍ବରୁ ସମ୍ମତି ନିଶ୍ଚିତ କରନ୍ତୁ।',
  topic: 'ବିଷୟ',
};
const hi: Dict = {
  tagline: 'उनकी आवाज़। उनकी भाषा। हमेशा परिवार में।',
  record: 'रिकॉर्ड', vault: 'परिवार तिजोरी', ask: 'दादी से पूछो', memoir: 'संस्मरण', settings: 'सेटिंग्स',
  tapToRecord: 'रिकॉर्ड करने के लिए दबाएँ', recording: 'रिकॉर्ड हो रहा है…', paused: 'रुका हुआ', pause: 'रोकें', resume: 'फिर शुरू', stop: 'रोकें और रखें',
  discard: 'फिर से रिकॉर्ड', save: 'परिवार तिजोरी में सहेजें', saved: 'परिवार तिजोरी में सहेजा गया',
  speaker: 'कौन बोल रहा है?', relation: 'रिश्ता (जैसे दादी, नानाजी)', title: 'इस याद का नाम',
  generation: 'पीढ़ी', place: 'जगह / गाँव', photo: 'फ़ोटो जोड़ें', capsule: 'टाइम कैप्सूल बनाकर बंद करें',
  unlockOn: 'खुलेगा', consent: 'वक्ता रिकॉर्ड और परिवार से साझा करने के लिए सहमत हैं',
  transcript: 'लिखित रूप', translation: 'अंग्रेज़ी अनुवाद',
  interviewer: 'स्मृति पूछती है', nextQ: 'एक और सवाल', followUps: 'आगे के सवाल',
  getFollowUps: 'सवाल सुझाएँ', liveText: 'लाइव कैप्शन', sarvam: 'Sarvam AI से लिखें',
  grandparents: 'दादा-दादी', parents: 'माता-पिता', youth: 'युवा',
  micHelp: 'फ़ोन पूछे तो माइक की अनुमति दें। आराम से बोलें।',
  needConsent: 'सहेजने से पहले सहमति की पुष्टि करें।',
  topic: 'विषय',
};
const kn: Dict = {
  tagline: 'ಅವರ ಧ್ವನಿ. ಅವರ ಭಾಷೆ. ಎಂದೆಂದಿಗೂ ಕುಟುಂಬದಲ್ಲಿ.',
  record: 'ರೆಕಾರ್ಡ್', vault: 'ಕುಟುಂಬ ಭಂಡಾರ', ask: 'ಅಜ್ಜಿಯನ್ನು ಕೇಳಿ', memoir: 'ನೆನಪಿನ ಪುಸ್ತಕ', settings: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
  tapToRecord: 'ರೆಕಾರ್ಡ್ ಮಾಡಲು ಒತ್ತಿ', recording: 'ರೆಕಾರ್ಡ್ ಆಗುತ್ತಿದೆ…', paused: 'ನಿಲ್ಲಿಸಲಾಗಿದೆ', pause: 'ನಿಲ್ಲಿಸಿ', resume: 'ಮುಂದುವರಿಸಿ', stop: 'ನಿಲ್ಲಿಸಿ ಉಳಿಸಿ',
  discard: 'ಮತ್ತೆ ರೆಕಾರ್ಡ್', save: 'ಕುಟುಂಬ ಭಂಡಾರಕ್ಕೆ ಉಳಿಸಿ', saved: 'ಕುಟುಂಬ ಭಂಡಾರಕ್ಕೆ ಉಳಿಸಲಾಗಿದೆ',
  speaker: 'ಯಾರು ಮಾತನಾಡುತ್ತಿದ್ದಾರೆ?', relation: 'ಸಂಬಂಧ (ಉದಾ: ಅಜ್ಜಿ, ತಾತ)', title: 'ಈ ನೆನಪಿಗೆ ಹೆಸರು',
  generation: 'ತಲೆಮಾರು', place: 'ಊರು / ಹಳ್ಳಿ', photo: 'ಫೋಟೋ ಸೇರಿಸಿ', capsule: 'ಸಮಯ ಕ್ಯಾಪ್ಸೂಲ್ ಆಗಿ ಮುಚ್ಚಿ',
  unlockOn: 'ತೆರೆಯುವ ದಿನ', consent: 'ಮಾತನಾಡುವವರು ರೆಕಾರ್ಡ್ ಮತ್ತು ಕುಟುಂಬದೊಂದಿಗೆ ಹಂಚಲು ಒಪ್ಪಿದ್ದಾರೆ',
  transcript: 'ಬರಹ ರೂಪ', translation: 'ಇಂಗ್ಲಿಷ್ ಅನುವಾದ',
  interviewer: 'ಸ್ಮೃತಿ ಕೇಳುತ್ತದೆ', nextQ: 'ಇನ್ನೊಂದು ಪ್ರಶ್ನೆ', followUps: 'ಮುಂದಿನ ಪ್ರಶ್ನೆಗಳು',
  getFollowUps: 'ಪ್ರಶ್ನೆ ಸೂಚಿಸಿ', liveText: 'ಲೈವ್ ಬರಹ', sarvam: 'Sarvam AI ನಿಂದ ಬರೆಯಿರಿ',
  grandparents: 'ಅಜ್ಜ-ಅಜ್ಜಿ', parents: 'ಅಪ್ಪ-ಅಮ್ಮ', youth: 'ಯುವಜನ',
  micHelp: 'ಫೋನ್ ಕೇಳಿದಾಗ ಮೈಕ್ ಅನುಮತಿ ನೀಡಿ. ನಿಧಾನವಾಗಿ ಮಾತನಾಡಿ.',
  needConsent: 'ಉಳಿಸುವ ಮೊದಲು ಒಪ್ಪಿಗೆ ಖಚಿತಪಡಿಸಿ.',
  topic: 'ವಿಷಯ',
};
const DICTS: Record<UiLang, Dict> = { en, or, hi, kn };
export const t = (lang: UiLang, key: string) => DICTS[lang][key] ?? en[key] ?? key;

export const genLabel = (lang: UiLang, g: Generation) => t(lang, g);

export type TopicKey = 'childhood' | 'food' | 'village' | 'heirloom' | 'advice' | 'festival';
export const TOPICS: TopicKey[] = ['childhood', 'food', 'festival', 'village', 'heirloom', 'advice'];
export const TOPIC_LABEL: Record<UiLang, Record<TopicKey, string>> = {
  en: { childhood: 'Childhood', food: 'Recipes', festival: 'Festivals', village: 'Village life', heirloom: 'Heirlooms', advice: 'Advice' },
  or: { childhood: 'ପିଲାଦିନ', food: 'ରୋଷେଇ', festival: 'ପର୍ବପର୍ବାଣି', village: 'ଗାଁ ଜୀବନ', heirloom: 'ପାରିବାରିକ ଜିନିଷ', advice: 'ଉପଦେଶ' },
  hi: { childhood: 'बचपन', food: 'पकवान', festival: 'त्योहार', village: 'गाँव का जीवन', heirloom: 'पुश्तैनी चीज़ें', advice: 'सीख' },
  kn: { childhood: 'ಬಾಲ್ಯ', food: 'ಅಡುಗೆ', festival: 'ಹಬ್ಬಗಳು', village: 'ಹಳ್ಳಿ ಜೀವನ', heirloom: 'ಮನೆತನದ ವಸ್ತುಗಳು', advice: 'ಸಲಹೆ' },
};

/** Warm, culturally grounded opening questions for the AI interviewer. */
export const PROMPTS: Record<UiLang, Record<TopicKey, string[]>> = {
  en: {
    childhood: ['What games did you play as a child, and who did you play with?', 'Describe the house you grew up in — what did it smell like in the morning?'],
    food: ['Which dish did your mother make that nobody makes the same way now? How was it made?', 'What did your kitchen cook on a rainy day?'],
    festival: ['Which festival did you wait for all year? What happened on that day?', 'Tell me about a wedding in the family you will never forget.'],
    village: ['Walk me through your village — the pond, the temple, the market.', 'How did you travel to the town when you were young?'],
    heirloom: ['Is there an object in this house with a story? Who did it belong to first?', 'What would you like this family to always keep safe?'],
    advice: ['What do you want your great-grandchildren to know about life?', 'What was the hardest year of your life, and what got you through it?'],
  },
  or: {
    childhood: ['ପିଲାଦିନେ କେଉଁ ଖେଳ ଖେଳୁଥିଲେ, କାହା ସହିତ?', 'ଆପଣ ବଢ଼ିଥିବା ଘର କେମିତି ଥିଲା? ସକାଳେ କି ବାସ୍ନା ଆସୁଥିଲା?'],
    food: ['ମା କେଉଁ ଖାଦ୍ୟ ତିଆରି କରୁଥିଲେ ଯାହା ଏବେ କେହି ସେମିତି କରନ୍ତି ନାହିଁ? କେମିତି ତିଆରି ହେଉଥିଲା?', 'ବର୍ଷା ଦିନେ ଘରେ କ\'ଣ ରନ୍ଧା ହେଉଥିଲା?'],
    festival: ['ବର୍ଷସାରା କେଉଁ ପର୍ବକୁ ଅପେକ୍ଷା କରୁଥିଲେ? ସେଦିନ କ\'ଣ ହେଉଥିଲା?', 'ପରିବାରର କେଉଁ ବାହାଘର କେବେ ଭୁଲିପାରିବେ ନାହିଁ?'],
    village: ['ଆପଣଙ୍କ ଗାଁ ବିଷୟରେ କୁହନ୍ତୁ — ପୋଖରୀ, ମନ୍ଦିର, ହାଟ।', 'ଯୁବାବସ୍ଥାରେ ସହରକୁ କେମିତି ଯାଉଥିଲେ?'],
    heirloom: ['ଏହି ଘରେ କୌଣସି ଜିନିଷର କାହାଣୀ ଅଛି କି? ପ୍ରଥମେ କାହାର ଥିଲା?', 'ପରିବାର ସବୁଦିନ କ\'ଣ ସାଇତି ରଖୁ ବୋଲି ଚାହାଁନ୍ତି?'],
    advice: ['ଆପଣଙ୍କ ନାତି-ନାତୁଣୀମାନେ ଜୀବନ ବିଷୟରେ କ\'ଣ ଜାଣନ୍ତୁ ବୋଲି ଚାହାଁନ୍ତି?', 'ଜୀବନର ସବୁଠୁ କଷ୍ଟର ବର୍ଷ କେଉଁଟି ଥିଲା, ଆଉ କ\'ଣ ସାହାରା ଦେଲା?'],
  },
  hi: {
    childhood: ['बचपन में आप कौन से खेल खेलते थे, और किसके साथ?', 'जिस घर में आप बड़े हुए, वह कैसा था? सुबह कैसी खुशबू आती थी?'],
    food: ['माँ कौन सा पकवान बनाती थीं जो अब कोई वैसा नहीं बनाता? वह कैसे बनता था?', 'बारिश के दिन रसोई में क्या बनता था?'],
    festival: ['पूरे साल आप किस त्योहार का इंतज़ार करते थे? उस दिन क्या होता था?', 'परिवार की कौन सी शादी आप कभी नहीं भूलेंगे?'],
    village: ['अपने गाँव की सैर कराइए — तालाब, मंदिर, बाज़ार।', 'जवानी में आप शहर कैसे जाते थे?'],
    heirloom: ['इस घर में कोई चीज़ है जिसकी अपनी कहानी है? वह पहले किसकी थी?', 'आप चाहते हैं कि यह परिवार हमेशा क्या संभाल कर रखे?'],
    advice: ['आप अपने परपोते-परपोतियों को ज़िंदगी के बारे में क्या बताना चाहेंगे?', 'आपकी ज़िंदगी का सबसे कठिन साल कौन सा था, और किसने सहारा दिया?'],
  },
  kn: {
    childhood: ['ಬಾಲ್ಯದಲ್ಲಿ ನೀವು ಯಾವ ಆಟ ಆಡುತ್ತಿದ್ದಿರಿ, ಯಾರ ಜೊತೆ?', 'ನೀವು ಬೆಳೆದ ಮನೆ ಹೇಗಿತ್ತು? ಬೆಳಿಗ್ಗೆ ಯಾವ ಪರಿಮಳ ಬರುತ್ತಿತ್ತು?'],
    food: ['ಅಮ್ಮ ಮಾಡುತ್ತಿದ್ದ ಯಾವ ಅಡುಗೆ ಈಗ ಯಾರೂ ಹಾಗೆ ಮಾಡುವುದಿಲ್ಲ? ಅದು ಹೇಗೆ ಮಾಡುತ್ತಿದ್ದರು?', 'ಮಳೆಗಾಲದ ದಿನ ಅಡುಗೆಮನೆಯಲ್ಲಿ ಏನು ಮಾಡುತ್ತಿದ್ದರು?'],
    festival: ['ವರ್ಷವಿಡೀ ಯಾವ ಹಬ್ಬಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದ್ದಿರಿ? ಆ ದಿನ ಏನಾಗುತ್ತಿತ್ತು?', 'ಕುಟುಂಬದ ಯಾವ ಮದುವೆಯನ್ನು ಎಂದಿಗೂ ಮರೆಯಲಾರಿರಿ?'],
    village: ['ನಿಮ್ಮ ಊರಿನ ಬಗ್ಗೆ ಹೇಳಿ — ಕೆರೆ, ದೇವಸ್ಥಾನ, ಸಂತೆ.', 'ಚಿಕ್ಕವರಿದ್ದಾಗ ಪಟ್ಟಣಕ್ಕೆ ಹೇಗೆ ಹೋಗುತ್ತಿದ್ದಿರಿ?'],
    heirloom: ['ಈ ಮನೆಯಲ್ಲಿ ಕಥೆಯಿರುವ ವಸ್ತು ಯಾವುದಾದರೂ ಇದೆಯೇ? ಅದು ಮೊದಲು ಯಾರದ್ದಾಗಿತ್ತು?', 'ಈ ಕುಟುಂಬ ಯಾವಾಗಲೂ ಏನನ್ನು ಜೋಪಾನ ಮಾಡಬೇಕು ಎಂದು ಬಯಸುತ್ತೀರಿ?'],
    advice: ['ನಿಮ್ಮ ಮರಿಮಕ್ಕಳಿಗೆ ಜೀವನದ ಬಗ್ಗೆ ಏನು ತಿಳಿಸಲು ಬಯಸುತ್ತೀರಿ?', 'ನಿಮ್ಮ ಜೀವನದ ಅತ್ಯಂತ ಕಷ್ಟದ ವರ್ಷ ಯಾವುದು, ಯಾವುದು ನಿಮ್ಮನ್ನು ಕಾಪಾಡಿತು?'],
  },
};

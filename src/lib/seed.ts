import type { Memory } from './types';

export const SEED_VERSION = 2;

/** Sample family memories for the demo. Clearly flagged `sample: true` and labeled in the UI. */
export const SAMPLE_MEMORIES: Memory[] = [
  {
    id: 'sample-pakhala',
    title: "Dadi's monsoon Pakhala & Badi Chura",
    speaker: 'Dadi (Sample)',
    relation: 'Grandmother',
    generation: 'grandparents',
    language: 'or',
    place: 'Cuttack, Odisha',
    transcript:
      'ବର୍ଷା ଦିନେ ଆମ ଘରେ ସବୁବେଳେ ପଖାଳ ହେଉଥିଲା। ରାତିରୁ ଭାତରେ ପାଣି ଦେଇ ରଖୁଥିଲୁ, ସକାଳକୁ ଟିକେ ଖଟା ହୋଇଯାଉଥିଲା। ତା ସହିତ ବଡ଼ି ଚୁରା — ବଡ଼ି ଭାଜି, ପିଆଜ, ରସୁଣ, କଞ୍ଚା ଲଙ୍କା ଆଉ ସୋରିଷ ତେଲ ଦେଇ ଚକଟୁଥିଲୁ। ମୋ ମା କହୁଥିଲେ, ଭଲ ପଖାଳ ପାଇଁ ଧୈର୍ଯ୍ୟ ଦରକାର। ଏବେ ବି ବର୍ଷା ହେଲେ ମୋତେ ସେ ରୋଷେଇ ଘରର ବାସ୍ନା ମନେପଡ଼େ।',
    translation:
      'On rainy days our house always had Pakhala. We soaked the rice in water overnight, and by morning it turned a little sour. With it came Badi Chura — fried badi crushed with onion, garlic, green chilli and mustard oil. My mother used to say good Pakhala needs patience. Even now, when it rains, I remember the smell of that kitchen.',
    tags: ['recipe', 'pakhala', 'badi chura', 'monsoon', 'rain', 'food', 'odisha', 'kitchen'],
    createdAt: '2026-11-02T09:30:00.000Z',
    consent: true,
    sample: true,
    hasAudio: false,
    scenes: ['rain', 'kitchen', 'kitchen', 'rain'],
  },
  {
    id: 'sample-davara',
    title: "Ajji's filter coffee & the brass davara",
    speaker: 'Ajji (Sample)',
    relation: 'Grandmother',
    generation: 'grandparents',
    language: 'kn',
    place: 'Basavanagudi, Bengaluru',
    transcript:
      'ಬೆಳಿಗ್ಗೆ ಐದು ಗಂಟೆಗೆ ಮನೆಯಲ್ಲಿ ಕಾಫಿ ಪುಡಿ ಹುರಿಯುವ ವಾಸನೆ ಬರುತ್ತಿತ್ತು. ಈ ಹಿತ್ತಾಳೆ ದವರ ಮತ್ತು ಲೋಟ ನನ್ನ ಮದುವೆಯಲ್ಲಿ ನನ್ನ ಅಮ್ಮ ಕೊಟ್ಟಿದ್ದು. ಡಿಕಾಕ್ಷನ್ ನಿಧಾನವಾಗಿ ಇಳಿಯಬೇಕು, ಅವಸರ ಮಾಡಬಾರದು. ಹಾಲು ನೊರೆ ಬರುವವರೆಗೆ ಎತ್ತರದಿಂದ ಸುರಿಯಬೇಕು. ಈ ದವರವನ್ನು ನೀವು ಜೋಪಾನವಾಗಿ ಇಟ್ಟುಕೊಳ್ಳಿ.',
    translation:
      'At five in the morning the house smelled of roasting coffee powder. This brass davara and tumbler were given to me by my mother at my wedding. The decoction must drip slowly — never rush it. Pour the milk from high up until it froths. Please keep this davara safe.',
    tags: ['coffee', 'filter coffee', 'heirloom', 'brass', 'davara', 'wedding', 'bengaluru', 'morning'],
    createdAt: '2026-11-10T03:00:00.000Z',
    consent: true,
    sample: true,
    hasAudio: false,
    scenes: ['coffee', 'lamp', 'coffee', 'lamp'],
  },
  {
    id: 'sample-train',
    title: "Nanaji's 1974 train journey",
    speaker: 'Nanaji (Sample)',
    relation: 'Grandfather',
    generation: 'grandparents',
    language: 'hi',
    place: 'Puri → Howrah',
    transcript:
      'उन्नीस सौ चौहत्तर में मैं पहली बार अकेले रेलगाड़ी से कलकत्ता गया था। माँ ने पोटली में सत्तू और अचार बाँध दिया था। पूरी रात खिड़की के पास बैठा रहा, खेत और नदियाँ देखता रहा। हावड़ा स्टेशन पर इतनी भीड़ थी कि मैं डर गया, पर एक अनजान आदमी ने मेरा रास्ता दिखाया। तब से मैंने सीखा — अजनबी की मदद करने से कभी मत डरो।',
    translation:
      'In 1974 I went to Calcutta alone by train for the first time. Mother tied sattu and pickle in a cloth bundle. I sat by the window all night, watching fields and rivers pass. Howrah station was so crowded that I got scared, but a stranger showed me the way. Since then I learned — never be afraid to help a stranger.',
    tags: ['train', 'journey', 'travel', '1974', 'calcutta', 'howrah', 'advice', 'kindness'],
    createdAt: '2026-11-18T12:15:00.000Z',
    consent: true,
    sample: true,
    hasAudio: false,
    scenes: ['village', 'train', 'train', 'village'],
  },
  {
    id: 'sample-capsule-2030',
    title: 'A letter to Nanditha & Nikitha, for 2030',
    speaker: 'Amma (Sample)',
    relation: 'Mother',
    generation: 'parents',
    language: 'en',
    place: 'Bengaluru',
    transcript:
      'My dear girls, by the time you open this you will be grown women with your own homes. I want you to remember the Sunday mornings when the three of us made dosa together and laughed at the burnt ones. Be kind to each other, always. Call your grandmother every week. I am so proud of you.',
    translation: '',
    tags: ['letter', 'time capsule', 'daughters', 'sisters', 'dosa', 'sunday', 'advice'],
    createdAt: '2026-12-01T14:00:00.000Z',
    capsuleUnlock: '2030-01-01',
    consent: true,
    sample: true,
    hasAudio: false,
    scenes: ['letter', 'kitchen', 'lamp', 'letter'],
  },
  {
    id: 'sample-kui-lullaby',
    title: 'Kui lullaby — Language Keeper',
    speaker: 'Bou Jema (Sample)',
    relation: 'Great-aunt',
    generation: 'grandparents',
    language: 'kui',
    place: 'Phulbani, Kandhamal',
    transcript:
      '(Sample card — a sung Kui lullaby belongs here. Kui is a Dravidian language of the Kandha community in Odisha with no widely used script of its own, so families record it in their own voice before it fades.)',
    translation:
      'Lullabies like this were sung while rocking babies to sleep under the sal trees. The words, melody and accent live only in the voices of elders. Record your own family\'s Kui or Ho songs here so the language keeps breathing.',
    tags: ['lullaby', 'kui', 'kandha', 'endangered language', 'song', 'kandhamal', 'language keeper', 'moon'],
    createdAt: '2026-10-21T16:00:00.000Z',
    consent: true,
    sample: true,
    hasAudio: false,
    scenes: ['moon', 'village', 'moon'],
  },
  {
    id: 'sample-ho-mage',
    title: 'Ho harvest song — Language Keeper',
    speaker: 'Ho Elder (Sample)',
    relation: 'Village elder',
    generation: 'grandparents',
    language: 'ho',
    place: 'Mayurbhanj, Odisha',
    transcript:
      '(Sample card — a Ho song for Mage Parab belongs here, in the elder\'s own voice. Ho is a Munda language of northern Odisha. Singbonga and the harvest live in that voice.)',
    translation:
      'At Mage, the Ho harvest festival, songs thank Singbonga and the fields. The words and the tune live with elders in Mayurbhanj and Keonjhar. Record your family\'s Ho song here so the language is not left only in archives.',
    tags: ['ho', 'mage', 'singbonga', 'harvest', 'endangered language', 'mayurbhanj', 'language keeper', 'song'],
    createdAt: '2026-10-28T11:00:00.000Z',
    consent: true,
    sample: true,
    hasAudio: false,
    scenes: ['village', 'moon', 'village'],
  },
];

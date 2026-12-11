/** Hand-drawn style SVG scene illustrations for the storybook (warm heirloom palette). */
const C = { p: '#FAF6F0', s: '#B84A27', y: '#D9822B', i: '#1E2436', m: '#4F6B4A', d: '#F1E7D8' };

export const SCENE_KEYS = ['rain', 'kitchen', 'coffee', 'lamp', 'train', 'village', 'letter', 'moon'] as const;
export type SceneKey = (typeof SCENE_KEYS)[number];

export function pickScene(text: string, i: number): SceneKey {
  const t = text.toLowerCase();
  const map: [SceneKey, string[]][] = [
    ['rain', ['rain', 'monsoon', 'ବର୍ଷା', 'बारिश', 'ಮಳೆ', 'river', 'नदी']],
    ['coffee', ['coffee', 'tea', 'chai', 'ಕಾಫಿ', 'चाय']],
    ['kitchen', ['cook', 'rice', 'food', 'recipe', 'dosa', 'ରୋଷେଇ', 'ଭାତ', 'खाना', 'ಅಡುಗೆ', 'pickle', 'अचार']],
    ['train', ['train', 'station', 'journey', 'रेल', 'स्टेशन', 'ರೈಲು', 'ଟ୍ରେନ']],
    ['lamp', ['lamp', 'brass', 'wedding', 'temple', 'puja', 'ದೀಪ', 'ಮದುವೆ', 'दीया', 'शादी', 'ଦୀପ']],
    ['letter', ['letter', 'write', 'school', 'पत्र', 'ಪತ್ರ', 'ଚିଠି']],
    ['moon', ['night', 'sleep', 'moon', 'lullaby', 'रात', 'ರಾತ್ರಿ', 'ରାତି']],
    ['village', ['village', 'field', 'farm', 'गाँव', 'खेत', 'ಊರು', 'ଗାଁ']],
  ];
  for (const [k, words] of map) if (words.some((w) => t.includes(w))) return k;
  return SCENE_KEYS[i % SCENE_KEYS.length];
}

export default function SceneArt({ scene, className = '' }: { scene: string; className?: string }) {
  return (
    <svg viewBox="0 0 400 240" className={className} role="img" aria-label={`Illustration: ${scene}`}>
      <rect width="400" height="240" fill={C.d} />
      {scene === 'rain' && (
        <g>
          <rect width="400" height="240" fill="#E7DCCB" />
          <path d="M0 190 Q100 170 200 190 T400 185 V240 H0Z" fill={C.m} opacity=".85" />
          <path d="M120 110 L200 60 L280 110 Z" fill={C.s} />
          <rect x="135" y="110" width="130" height="80" fill={C.p} />
          <rect x="185" y="140" width="30" height="50" fill={C.i} />
          <ellipse cx="90" cy="40" rx="70" ry="25" fill="#9AA0AE" />
          <ellipse cx="320" cy="35" rx="80" ry="28" fill="#9AA0AE" />
          {Array.from({ length: 26 }).map((_, k) => (
            <line key={k} x1={(k * 37) % 400} y1={60 + ((k * 53) % 120)} x2={(k * 37) % 400 - 6} y2={74 + ((k * 53) % 120)} stroke={C.i} strokeWidth="2" opacity=".45" />
          ))}
        </g>
      )}
      {scene === 'kitchen' && (
        <g>
          <rect y="170" width="400" height="70" fill="#C9B79C" />
          <ellipse cx="200" cy="165" rx="110" ry="22" fill={C.y} />
          <path d="M110 160 Q200 230 290 160 Z" fill={C.s} />
          <ellipse cx="200" cy="158" rx="80" ry="14" fill={C.p} />
          <circle cx="175" cy="155" r="6" fill={C.m} /><circle cx="215" cy="153" r="5" fill={C.y} /><circle cx="235" cy="158" r="4" fill={C.s} />
          <path d="M170 120 q10 -20 0 -40 M200 115 q10 -25 0 -50 M230 120 q10 -20 0 -40" stroke={C.i} strokeWidth="3" fill="none" opacity=".35" />
          <circle cx="340" cy="60" r="26" fill={C.y} opacity=".5" />
        </g>
      )}
      {scene === 'coffee' && (
        <g>
          <rect y="180" width="400" height="60" fill="#C9B79C" />
          <path d="M150 180 L160 110 H240 L250 180 Z" fill="#C79A3B" />
          <ellipse cx="200" cy="110" rx="40" ry="8" fill="#8A5A2B" />
          <ellipse cx="200" cy="182" rx="80" ry="12" fill="#B8862F" />
          <path d="M120 182 Q200 205 280 182" stroke="#8A6420" strokeWidth="4" fill="none" />
          <path d="M185 95 q12 -20 0 -40 M215 95 q12 -20 0 -40" stroke={C.i} strokeWidth="3" fill="none" opacity=".35" />
          <circle cx="60" cy="50" r="22" fill={C.y} />
        </g>
      )}
      {scene === 'lamp' && (
        <g>
          <rect width="400" height="240" fill="#2A2F45" />
          <circle cx="200" cy="95" r="70" fill={C.y} opacity=".25" />
          <path d="M200 60 q-14 25 0 45 q14 -20 0 -45" fill="#F2B544" />
          <path d="M160 110 H240 L225 130 H175 Z" fill="#C79A3B" />
          <rect x="193" y="130" width="14" height="60" fill="#C79A3B" />
          <path d="M160 205 Q200 185 240 205 Z" fill="#C79A3B" />
          {[60, 330, 100, 300].map((x, k) => <circle key={k} cx={x} cy={40 + k * 30} r="3" fill={C.y} />)}
        </g>
      )}
      {scene === 'train' && (
        <g>
          <rect width="400" height="240" fill="#F3D9B5" />
          <circle cx="320" cy="60" r="30" fill={C.y} />
          <path d="M0 170 Q120 140 250 165 T400 160 V240 H0Z" fill={C.m} opacity=".7" />
          <rect x="0" y="195" width="400" height="6" fill={C.i} />
          <rect x="40" y="140" width="110" height="50" rx="6" fill={C.s} />
          <rect x="155" y="140" width="110" height="50" rx="6" fill={C.s} />
          <rect x="270" y="125" width="80" height="65" rx="8" fill={C.i} />
          {[55, 90, 120, 170, 205, 235].map((x) => <rect key={x} x={x} y="150" width="20" height="16" fill={C.p} />)}
          {[60, 130, 180, 250, 290, 330].map((x) => <circle key={x} cx={x} cy="195" r="9" fill={C.i} />)}
          <path d="M320 120 q10 -20 30 -25 q-5 -15 20 -20" stroke="#9AA0AE" strokeWidth="10" fill="none" strokeLinecap="round" opacity=".6" />
        </g>
      )}
      {scene === 'village' && (
        <g>
          <rect width="400" height="240" fill="#F3E6CF" />
          <circle cx="80" cy="55" r="26" fill={C.y} />
          <path d="M0 160 Q200 120 400 160 V240 H0Z" fill={C.m} />
          <ellipse cx="290" cy="200" rx="80" ry="18" fill="#7FA4B5" />
          <path d="M140 150 L180 110 L220 150 Z" fill={C.s} /><rect x="150" y="150" width="60" height="40" fill={C.p} />
          <path d="M240 140 L262 120 L284 140 Z" fill={C.s} /><rect x="246" y="140" width="32" height="26" fill={C.p} />
          <rect x="60" y="120" width="8" height="70" fill="#6B4A2B" /><circle cx="64" cy="110" r="28" fill="#3F5A3B" />
          <rect x="340" y="110" width="8" height="70" fill="#6B4A2B" /><circle cx="344" cy="100" r="30" fill="#3F5A3B" />
        </g>
      )}
      {scene === 'letter' && (
        <g>
          <rect width="400" height="240" fill="#EADCC4" />
          <rect x="110" y="40" width="180" height="160" rx="4" fill={C.p} transform="rotate(-4 200 120)" />
          {[70, 90, 110, 130, 150].map((y) => <line key={y} x1="130" y1={y} x2="270" y2={y - 8} stroke={C.i} strokeWidth="2" opacity=".35" />)}
          <circle cx="250" cy="175" r="16" fill={C.s} />
          <path d="M300 60 L340 20" stroke={C.i} strokeWidth="6" strokeLinecap="round" />
        </g>
      )}
      {scene === 'moon' && (
        <g>
          <rect width="400" height="240" fill="#1E2436" />
          <circle cx="300" cy="60" r="30" fill="#F6E7C1" /><circle cx="312" cy="52" r="26" fill="#1E2436" />
          {[[40, 40], [90, 80], [150, 30], [220, 70], [360, 120], [60, 130]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2" fill="#F6E7C1" />)}
          <path d="M0 200 Q200 170 400 200 V240 H0Z" fill="#2F3B2E" />
          <path d="M120 150 Q200 210 280 150" stroke={C.y} strokeWidth="5" fill="none" />
          <line x1="120" y1="150" x2="140" y2="60" stroke={C.y} strokeWidth="3" /><line x1="280" y1="150" x2="260" y2="60" stroke={C.y} strokeWidth="3" />
          <ellipse cx="200" cy="165" rx="30" ry="12" fill={C.s} />
        </g>
      )}
    </svg>
  );
}

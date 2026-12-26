// What the PH Talk page shows, read from the finished files themselves.
import type { Bi } from '~/data/case-studies';

const b = (en: string, ar: string): Bi => ({ en, ar });

/** The three lights of the studio, in the order they stand on the set, from left to right. */
export const lights = [
  { id: 'guest', name: b('Guest', 'الضيفة') },
  { id: 'wall', name: b('Wall', 'الجدار') },
  { id: 'host', name: b('Host', 'المحاورة') },
];

export type Cam = 'guest' | 'wide' | 'host';
export const cams: { id: Cam; name: Bi }[] = [
  { id: 'guest', name: b('Guest', 'الضيفة') },
  { id: 'wide', name: b('Wide shot', 'المشهد العام') },
  { id: 'host', name: b('Host', 'المحاورة') },
];

/** Episode 6 as it was cut: the second at which each angle takes over. The opening title counts as the wide shot. */
export const cut: [number, Cam | null][] = [
  [0, null],
  [8.04, 'host'],
  [22.72, 'wide'],
  [26.68, 'guest'],
  [30.24, 'wide'],
  [37, 'host'],
  [43.16, 'guest'],
  [89.12, 'wide'],
  [103.2, 'guest'],
  [116.68, 'host'],
  [118.84, 'wide'],
  [143.4, 'guest'],
  [211.76, 'wide'],
  [229.36, 'host'],
  [237.96, 'wide'],
  [261.28, 'guest'],
  [298.56, 'wide'],
  [318, 'guest'],
  [344.36, 'host'],
  [369.4, 'guest'],
  [409.44, 'wide'],
  [433.76, 'guest'],
  [445.48, 'host'],
  [447.28, 'guest'],
  [458.64, 'wide'],
  [465.44, 'host'],
  [499.24, 'wide'],
  [524.32, 'host'],
  [533.52, null],
];
export const length = 543.08;

/** The loudness of the episode in 480 steps, two digits each. */
export const voice =
  '999099999194788097549049706770677660575585755671195941616650504559625840603230313537372717223617192529191717412420361813284330292630393629243727254135353515265938421877563864657187667458513447223149557146697271996953688550445451584228455036346238372632355466675951425641374350375129313424344236264547384041614630384510643836635144363277475537400839833633386338445766756564625651354666577249696056545455433531515848696659662763484337474650456266584139664525738052576438352656493057545048486163515445565063866259525344336054363539475343583039464832215657524639363950344342645434256343434525485350604657515540412245464648634648343644294142483929363519301855514746543026394135314129433942675739324442262720993744503424373952473934373768543332667569669958845164635455614656674240707246464537193449618558497554676747281824405245293935413838424631363044345130274026433733374362504131413940896477799472623937262154669287747659485056675457574244784772504263634412030000';

/** The covers. `x` is where the face sits when the picture is cut to a portrait; a wide one keeps its whole frame. */
export const guests: { id: string; name: Bi; x?: number }[] = [
  { id: 'civic', name: b('Civic engagement and public health', 'الالتزام المدني والصحة العامة') },
  { id: 'obesity', name: b('Obesity', 'السمنة'), x: 20 },
  { id: 'pressure', name: b('High blood pressure', 'ارتفاع ضغط الدم'), x: 15 },
  { id: 'sleep', name: b('Sleep disorders', 'اضطرابات النوم'), x: 10 },
  { id: 'cyst', name: b('Hydatid cyst', 'الكيسة المائية'), x: 19 },
  { id: 'digital', name: b('Digital health', 'رقمنة مجال الصحة'), x: 22 },
  { id: 'memory', name: b('Memory and focus', 'الذاكرة والتركيز'), x: 15 },
  { id: 'team', name: b('Working as one team', 'التعاون بين المهنيين'), x: 14 },
  { id: 'career', name: b('Careers in pharmacy', 'آفاق المهنة في الصيدلة'), x: 10 },
  { id: 'travel', name: b('Medicines for a trip', 'الاستعداد الطبي للسفر') },
];

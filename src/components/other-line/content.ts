// Text and notes of the "The Other Line" page (src/pages/work/other-line.astro), in English and Arabic.
const b = (en: string, ar: string) => ({ en, ar });

export const text = {
  intro: b(
    'You pick a line, and the other one moves. A 50 second film that shows why, then offers the fix: one line for everyone.',
    'تختار طابوراً، فيتحرك الآخر. فيلم من 50 ثانية يشرح السبب، ثم يقترح الحل: طابور واحد للجميع.'
  ),
  play: b('Play the film with sound', 'شغّل الفيلم بالصوت'),
  pick: b('Try your luck: pick a line', 'جرّب حظك: اختر طابوراً'),
  pickSay: b(
    'You are the one in the yellow coat. Tap any line, then wait to see which one moves.',
    'أنت صاحب المعطف الأصفر. المس أي طابور، وانتظر لترى أيها يتحرك.'
  ),
  toOne: b('Make it one line', 'اجعلها طابوراً واحداً'),
  one: b('Now there is no wrong line', 'الآن لا يوجد طابور خاطئ'),
  oneSay: b('Whoever comes first goes first.', 'من يصل أولاً يُخدم أولاً.'),
  oneMore: b('Even the customer with the huge cart can’t hold you up.', 'حتى صاحب العربة الكبيرة لا يؤخّرك.'),
  toThree: b('Back to three lines', 'أعدها ثلاثة طوابير'),
  sound: b('Every line has its instrument', 'لكل طابور آلة موسيقية'),
  soundSay: b(
    'The two never play the same tune until the lines become one. The score is original, written to the movement of the film.',
    'لا يعزف الاثنان اللحن نفسه إلا حين يصير الطابور واحداً. اللحن أصلي، كُتب على حركة الفيلم.'
  ),
  clarinet: b('Clarinet, the other line', 'الكلارينيت، الطابور الآخر'),
  bass: b('Double bass, your line', 'الكونترباص، طابورك'),
  twoTunes: b('Two lines, two tunes', 'طابوران، لحنان'),
  twoAt: b('From second 2', 'من الثانية 2'),
  oneTune: b('One line, one tune', 'طابور واحد، لحن واحد'),
  oneAt: b('From second 31', 'من الثانية 31'),
  cars: b('Now, how do we do it with cars?', 'والآن، كيف نفعلها مع السيارات؟'),
  exit: b('EXIT', 'خروج'),
};

/** What the score says after each round. */
export const say = {
  start: b('You have not picked yet', 'لم تختر بعد'),
  label: b('You were in the fastest line', 'كنت في الطابور الأسرع'),
  odds: b('Whichever line you pick, your chance is one in three.', 'مهما اخترت، ففرصتك واحدة من ثلاث.'),
};

/** Real notes of the score: second in the film, pitch, length in seconds. */
export type Note = [number, number, number];
export const clarinet: Note[] = [
  [2.38, 74, 0.174],
  [2.651, 77, 0.124],
  [2.794, 81, 0.186],
  [3.066, 80, 0.124],
  [3.208, 81, 0.186],
  [3.48, 77, 0.124],
  [3.623, 74, 0.186],
  [4.037, 76, 0.174],
  [4.308, 79, 0.124],
  [4.451, 82, 0.186],
  [4.723, 81, 0.124],
  [4.865, 76, 0.186],
  [5.28, 73, 0.207],
];
export const bass: Note[] = [
  [2.377, 50, 1.077],
  [4.454, 50, 0.207],
  [4.869, 52, 0.207],
  [5.283, 53, 0.207],
  [5.554, 54, 0.124],
  [5.697, 55, 0.381],
  [6.111, 53, 0.381],
];
/** The shared tune. The double bass plays it two octaves lower. */
export const shared: Note[] = [
  [31.2, 72, 0.174],
  [31.472, 77, 0.124],
  [31.615, 81, 0.187],
  [31.887, 80, 0.124],
  [32.03, 81, 0.187],
  [32.302, 77, 0.124],
  [32.445, 74, 0.249],
  [32.86, 74, 0.174],
  [33.132, 77, 0.124],
  [33.275, 82, 0.187],
  [33.547, 81, 0.124],
  [33.69, 79, 0.187],
  [33.962, 76, 0.124],
  [34.105, 72, 0.249],
];

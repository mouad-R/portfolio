// Everything the nuqta page says, in both languages, plus the few numbers it draws from.
export const wave = [
  44, 50, 58, 58, 47, 52, 48, 48, 38, 38, 32, 58, 52, 63, 56, 51, 51, 51, 44, 45, 40, 38, 40, 34, 48, 56, 42, 40, 41,
  39, 36, 28, 27, 88, 68, 62, 86, 59, 61, 84, 60, 69, 73, 36, 83, 65, 59, 87, 62, 58, 87, 59, 67, 73, 57, 80, 68, 61,
  86, 62, 59, 88, 60, 67, 80, 46, 74, 80, 81, 90, 65, 61, 89, 58, 60, 84, 57, 68, 68, 37, 90, 76, 70, 92, 60, 58, 88,
  35, 68, 84, 55, 85, 72, 60, 86, 62, 55, 84, 53, 71, 85, 67, 85, 75, 68, 84, 67, 56, 72, 71, 65, 57, 48, 64, 38, 61,
  57, 53, 68, 48, 43, 51, 96, 55, 82, 81, 66, 80, 71, 63, 84, 60, 55, 91, 54, 79, 79, 61, 70, 68, 60, 74, 56, 50, 68,
  35, 43, 49, 34, 80, 69, 68, 92, 74, 84, 90, 75, 85, 96, 85, 88, 99, 97, 94, 79, 64, 100, 100, 91, 88, 74, 72, 85, 60,
  68, 62, 33, 52, 26, 14,
];

export interface Two {
  en: string;
  ar: string;
}

export const panels: { say: Two; at: string; lift: number }[] = [
  { at: '0:01', lift: 0, say: { en: 'A dot lands beside the k', ar: 'تهبط نقطة بجانب حرف k' } },
  { at: '0:03', lift: 7, say: { en: 'It finishes the sentence', ar: 'تُكمل الجملة' } },
  { at: '0:04', lift: -4, say: { en: 'The k kicks it off the stage', ar: 'يركلها حرف k خارج المسرح' } },
  { at: '0:06', lift: 9, say: { en: 'It lands on Layla’s phone', ar: 'تهبط على هاتف ليلى' } },
  { at: '0:10', lift: 3, say: { en: 'It becomes the send button', ar: 'تصير زر الإرسال' } },
  { at: '0:12', lift: -6, say: { en: 'The money goes with it', ar: 'ويسافر المبلغ معها' } },
  { at: '0:17', lift: 8, say: { en: 'Sixty thousand pins say Sent', ar: 'ستون ألف دبوس تكتب Sent' } },
  { at: '0:21', lift: 0, say: { en: 'It opens on Omar’s phone', ar: 'تنفتح على هاتف عمر' } },
  { at: '0:26', lift: 6, say: { en: 'The old sentence comes down', ar: 'تسقط الجملة القديمة' } },
  { at: '0:28', lift: -3, say: { en: 'And the dot ends the subject', ar: 'وتنهي النقطة الموضوع' } },
];

export const sets: { key: string; name: Two; note: Two }[] = [
  {
    key: 'a',
    name: { en: 'The sentence', ar: 'الجملة' },
    note: {
      en: 'The dot lands on the first beat, and it squashes a little when it does. It is candy, not steel.',
      ar: 'تهبط النقطة مع أول نبضة، وتنضغط قليلًا لحظة اللمس، فهي من الحلوى لا من الفولاذ.',
    },
  },
  {
    key: 'b',
    name: { en: 'Layla’s phone', ar: 'هاتف ليلى' },
    note: {
      en: 'The amount, the note and the slider are solid objects standing on the glass, so the sun that crosses the floor crosses them too.',
      ar: 'المبلغ والملاحظة وزر السحب أجسام حقيقية واقفة على الزجاج، فالشمس التي تعبر الأرض تعبر فوقها أيضًا.',
    },
  },
  {
    key: 'c',
    name: { en: 'The pin field', ar: 'حقل الدبابيس' },
    note: {
      en: 'There are 59,858 pins. Each one decides how high to stand and how green to glow from how close the dot has passed.',
      ar: 'عددها 59,858 دبوسًا، وكل واحد يحدد ارتفاعه وشدة ضوئه حسب قرب النقطة حين مرّت به.',
    },
  },
  {
    key: 'd',
    name: { en: 'Omar’s phone', ar: 'هاتف عمر' },
    note: {
      en: 'The dot stretches into the payment, waits while the balance counts up, then closes back into a dot.',
      ar: 'تتمدد النقطة لتصير الحوالة، وتنتظر حتى يكتمل الرصيد، ثم تنغلق وتعود نقطة.',
    },
  },
  {
    key: 'e',
    name: { en: 'The full stop', ar: 'النهاية' },
    note: {
      en: 'Eleven letters come down as a rigid body simulation, not by hand. Then every letter of نقطة gets a lamp of its own.',
      ar: 'تسقط الحروف الأحد عشر بمحاكاة فيزيائية لا بتحريك يدوي، ثم ينال كل حرف من «نقطة» مصباحًا خاصًا به.',
    },
  },
];

// Text of the radd page (src/pages/work/radd.astro), in English and Arabic.
const b = (en: string, ar: string) => ({ en, ar });

/** The thread: each question is a customer message, each answer is a reply. */
export const thread = [
  {
    q: b('What is radd?', 'ما هو ردّ؟'),
    a: b(
      'A fictional inbox for online shops. It answers every customer in their own language. The name is Arabic for “reply”.',
      'منصة خيالية لرسائل المتاجر، تجيب كل عميل بلغته. واسمها هو وظيفتها.'
    ),
  },
  {
    q: b('Why does the film start with one message?', 'لماذا يبدأ الفيلم برسالة واحدة؟'),
    a: b(
      'Because a shop never feels “message volume”. It feels one question, asked thousands of times. The first message you see is the first one to get its answer.',
      'لأن المتجر لا يشعر بـ«حجم الرسائل»، بل بسؤال واحد يتكرر آلاف المرات. أول رسالة تراها هي أول رسالة تجد جوابها.'
    ),
  },
  {
    q: b('Was there a rule?', 'هل كانت هناك قاعدة؟'),
    a: b(
      'One. Nothing simply appears. Everything has to come out of what was there before it.',
      'قاعدة واحدة: لا شيء يظهر من فراغ. كل عنصر يخرج من الذي قبله.'
    ),
  },
];

/** The live film: what each part shows, and the seconds it covers. */
export const moves = [
  {
    from: 1,
    to: 4.3,
    still: 'divide',
    t: b('One message becomes two', 'رسالة تصير رسالتين'),
    d: b(
      'The first bubble gathers itself, stretches a neck and lets go. The second lands with its own weight.',
      'تتجمع الفقاعة الأولى، ويتمدد عنقها، ثم تنفصل عنها الثانية وتستقر بوزنها.'
    ),
  },
  {
    from: 4.3,
    to: 9.9,
    still: 'count',
    t: b('The messages are the number', 'الرسائل هي الرقم'),
    d: b(
      'No number is laid over the wall. The messages light up and reshape as each digit rolls through them.',
      'لا رقم فوق الجدار. الرسائل نفسها تضيء وتتشكّل بينما يتدحرج كل رقم عبرها.'
    ),
  },
  {
    from: 9.9,
    to: 15,
    still: 'whirl',
    t: b('One reply pulls them all in', 'ردّ واحد يجذب الجميع'),
    d: b(
      'The first message turns over into its answer. The rest follow a single spiral into it, and it grows into the logo.',
      'تنقلب أول رسالة إلى جوابها. تتبعها البقية في تيار حلزوني واحد، فتكبر وتصير الشعار.'
    ),
  },
  {
    from: 15,
    to: 26.3,
    still: 'reply',
    t: b('The logo opens into the product', 'الشعار ينفتح على المنتج'),
    d: b(
      'The window unfolds from the logo. Then the order, the distance and the time fold into one sentence.',
      'تنفتح النافذة من الشعار، ثم يدخل الطلب والمسافة والموعد في جملة واحدة.'
    ),
  },
  {
    from: 26.3,
    to: 33.2,
    still: 'mirror',
    t: b('The cursor becomes a mirror', 'المؤشر يصير مرآة'),
    d: b(
      'The typing cursor grows into a line, and the interface turns over it into Arabic.',
      'يتمدد مؤشر الكتابة ويصير خطًا، وتنقلب حوله الواجهة إلى العربية.'
    ),
  },
  {
    from: 33.2,
    to: 43.8,
    still: 'zero',
    t: b('Back to zero', 'العودة إلى الصفر'),
    d: b(
      'Each message turns over once when its reply arrives, and the counter rolls down with them.',
      'تنقلب كل رسالة مرة واحدة حين يصل ردّها، وينزل العدّاد معها.'
    ),
  },
];

export const colours = [
  {
    hex: '#1A0F2E',
    ink: '#C7B3FF',
    n: b('Night shift', 'وردية الليل'),
    d: b('Everything unanswered', 'كل ما لم يُجب عنه'),
  },
  { hex: '#C7B3FF', ink: '#1A0F2E', n: b('Question', 'السؤال'), d: b('Every customer', 'كل العملاء') },
  { hex: '#FFB81C', ink: '#1A0F2E', n: b('Reply', 'الردّ'), d: b('Only radd', 'لردّ وحده') },
  { hex: '#F3EFFC', ink: '#1A0F2E', n: b('Daylight', 'ضوء النهار'), d: b('The product', 'المنتج') },
];

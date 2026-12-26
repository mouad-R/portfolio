// What each work is and what went into it: a short statement, the parts of the work with an icon each, and the tools.
// Shown by components/work/Crafts.astro on every work page, in that page's own colours.
// Kept apart from projects.ts because /admin rewrites that file in full.

import type { Bi } from './case-studies';

/** 48 by 48 line drawings. The part with the class "on" takes the page's accent and moves on hover, in the way named by `move`. */
export const icons = {
  idea: {
    move: 'blink',
    d: '<path d="M18 33c-4.5-3-7-7-7-12a13 13 0 0 1 26 0c0 5-2.5 9-7 12v4H18zM20 42h8"/><path class="on" d="M19 21l5 5 5-5M24 26v11"/>',
  },
  story: {
    move: 'blink',
    d: '<rect x="5" y="9" width="17" height="13" rx="2.5"/><rect x="26" y="9" width="17" height="13" rx="2.5"/><rect x="5" y="27" width="17" height="13" rx="2.5"/><rect class="on" x="26" y="27" width="17" height="13" rx="2.5"/>',
  },
  character: {
    move: 'nod',
    d: '<circle cx="24" cy="16" r="10"/><path d="M7 42c1.5-8 8-12 17-12s15.5 4 17 12"/><path class="on" d="M19.5 18c2 3 7 3 9 0"/>',
  },
  layout: {
    move: 'blink',
    d: '<path d="M24 12c-5-4-12-4-18-3v29c6-1 13-1 18 3 5-4 12-4 18-3V9c-6-1-13-1-18 3zM11 17c3 0 5.5.5 8 2M11 24c3 0 5.5.5 8 2"/><path class="on" d="M24 12v29"/>',
  },
  plane: {
    move: 'fall',
    d: '<path d="M24 5c2 0 3 3 3 7v7l15 9v4l-15-5v9l5 4v3l-8-2-8 2v-3l5-4v-9L6 32v-4l15-9v-7c0-4 1-7 3-7z"/><path class="on" d="M10 38v5M38 38v5"/>',
  },
  globe: {
    move: 'blink',
    d: '<circle cx="24" cy="24" r="18"/><path d="M6 24h36M24 6c-6 5-8 11-8 18s2 13 8 18"/><path class="on" d="M24 6c6 5 8 11 8 18s-2 13-8 18"/>',
  },
  map: {
    move: 'fall',
    d: '<path d="M5 14l12-5 14 5 12-5v26l-12 5-14-5-12 5zM17 9v26M31 14v26"/><circle class="on dot" cx="24" cy="21" r="3.2"/>',
  },
  cube: {
    move: 'blink',
    d: '<path d="M24 5l16 9v20l-16 9-16-9V14zM8 14l16 9 16-9"/><path class="on" d="M24 23v20"/>',
  },
  screen: {
    move: 'slide',
    d: '<rect x="12" y="4" width="24" height="40" rx="5"/><path d="M18 14h12M18 20h7"/><circle class="on dot" cx="24" cy="34" r="3.2"/>',
  },
  sound: {
    move: 'swell',
    d: '<path d="M6 20v8M15 12v24M33 11v26M42 19v10"/><path class="on" d="M24 7v34"/>',
  },
  voice: {
    move: 'blink',
    d: '<rect x="16" y="5" width="16" height="25" rx="8"/><path d="M9 23c0 9 6 14 15 14s15-5 15-14M24 37v6M17 43h14"/><path class="on" d="M21.5 14h5M21.5 20h5"/>',
  },
  score: {
    move: 'fall',
    d: '<path d="M18 36V11l21-5v25M18 19l21-5"/><circle cx="13" cy="36" r="5"/><circle class="on dot" cx="34" cy="31" r="5"/>',
  },
  design: {
    move: 'slide',
    d: '<circle cx="18" cy="18" r="12"/><rect class="on" x="20" y="20" width="22" height="22" rx="4"/>',
  },
  code: {
    move: 'slide',
    d: '<path d="M15 13L5 24l10 11M33 13l10 11-10 11"/><path class="on" d="M27 10l-6 28"/>',
  },
  motion: {
    move: 'ease',
    d: '<path d="M8 37C24 37 22 11 40 11"/><path d="M8 32.5l4.5 4.5L8 41.5 3.5 37zM40 6.5l4.5 4.5-4.5 4.5-4.5-4.5z"/><circle class="on dot" cx="0" cy="0" r="3.2"/>',
  },
  track: {
    move: 'nod',
    d: '<path d="M6 15V6h9M33 6h9v9M42 33v9h-9M15 42H6v-9"/><circle cx="24" cy="24" r="8"/><path class="on" d="M24 13v22M13 24h22"/>',
  },
  direct: {
    move: 'clap',
    d: '<rect x="6" y="20" width="36" height="22" rx="3"/><path d="M6 27h36"/><path class="on" d="M7 17l33-9"/>',
  },
  shoot: {
    move: 'blink',
    d: '<rect x="5" y="14" width="27" height="21" rx="4"/><path d="M32 21.5l10.5-5.5v17L32 27.5"/><circle class="on dot" cx="12.5" cy="21" r="2.4"/>',
  },
  set: {
    move: 'nod',
    d: '<path d="M7 40V25a4 4 0 0 1 8 0v6h14v-6a4 4 0 0 1 8 0v15M11 21v-5a7 7 0 0 1 7-7h8a7 7 0 0 1 7 7v5M7 40h30M11 40v3M33 40v3"/><path class="on" d="M42 43V20M42 20c-3-1-4-4-3-8 3 1 5 4 3 8z"/>',
  },
  light: {
    move: 'blink',
    d: '<path d="M17 6h14l5 15H12z"/><path class="on" d="M13 28L8 41M24 28v14M35 28l5 13"/>',
  },
  edit: {
    move: 'cut',
    d: '<rect x="5" y="13" width="17" height="8" rx="2"/><rect x="26" y="13" width="17" height="8" rx="2"/><rect x="5" y="27" width="10" height="8" rx="2"/><rect x="19" y="27" width="24" height="8" rx="2"/><path class="on" d="M17 7v34"/>',
  },
  colour: {
    move: 'nod',
    d: '<circle cx="24" cy="17" r="11"/><circle cx="16.5" cy="30" r="11"/><circle class="on" cx="31.5" cy="30" r="11"/>',
  },
  wear: {
    move: 'swap',
    d: '<path d="M17 8l-11 6 3.5 9 5-2v20h19V21l5 2 3.5-9-11-6c-1.5 3-4 4.5-7 4.5S18.5 11 17 8z"/><path class="on" d="M24 5v38"/>',
  },
  social: {
    move: 'slide',
    d: '<rect x="14" y="6" width="29" height="36" rx="4"/><path d="M8 11v26M14 34l9-9 7 7 5-5 8 8"/><circle class="on dot" cx="33" cy="16" r="3.2"/>',
  },
} as const;

/** `mark` is the short name on the tile; `icon` is a drawing from the tabler set. */
export const tools = {
  ae: { name: 'After Effects', mark: 'Ae' },
  pr: { name: 'Premiere Pro', mark: 'Pr' },
  ps: { name: 'Photoshop', mark: 'Ps' },
  ai: { name: 'Illustrator', mark: 'Ai' },
  lr: { name: 'Lightroom', mark: 'Lr' },
  // three drops around one point, drawn for this site
  resolve: {
    name: 'DaVinci Resolve',
    d: '<path d="M12 11.4C9.3 9.8 8.1 8 8.1 6.2a3.9 3.9 0 0 1 7.8 0C15.9 8 14.7 9.8 12 11.4z"/><path transform="rotate(120 12 12.9)" d="M12 11.4C9.3 9.8 8.1 8 8.1 6.2a3.9 3.9 0 0 1 7.8 0C15.9 8 14.7 9.8 12 11.4z"/><path transform="rotate(240 12 12.9)" d="M12 11.4C9.3 9.8 8.1 8 8.1 6.2a3.9 3.9 0 0 1 7.8 0C15.9 8 14.7 9.8 12 11.4z"/>',
  },
  blender: { name: 'Blender', icon: 'tabler:brand-blender' },
  python: { name: 'Python', icon: 'tabler:brand-python' },
  js: { name: 'JavaScript', icon: 'tabler:brand-javascript' },
} as const;

export interface Crafts {
  /** The statement. Left out where the page already opens with its own. */
  lead?: Bi;
  /** A small line under it: credits that are not Mouad's, or what kind of project it is. */
  note?: Bi;
  tools: (keyof typeof tools)[];
  parts: { icon: keyof typeof icons; name: Bi; text: Bi }[];
}

const b = (en: string, ar: string): Bi => ({ en, ar });

export const crafts: Record<string, Crafts> = {
  omraty: {
    lead: b(
      'Omraty VIP is a Saudi platform that brings the services of an Umrah trip together in one place. I produced its launch content: a promo film, six episodes that explain the platform step by step, and the campaign designs.',
      'عمرتي VIP منصة سعودية تجمع خدمات رحلة العمرة في مكان واحد. توليتُ إنتاج محتواها البصري للإطلاق: فيلم ترويجي، وست حلقات تشرح المنصة خطوة بخطوة، وتصاميم الحملة.'
    ),
    note: b('Logo and platform: Omraty VIP', 'الشعار والمنصة: عمرتي VIP'),
    tools: ['ae', 'pr', 'ps', 'ai', 'blender'],
    parts: [
      {
        icon: 'shoot',
        name: b('Filming', 'التصوير'),
        text: b('Six episodes led by a presenter.', 'ست حلقات بمقدّم أمام الكاميرا.'),
      },
      {
        icon: 'edit',
        name: b('Editing', 'المونتاج'),
        text: b('11 minutes of finished content.', '11 دقيقة من المحتوى النهائي.'),
      },
      {
        icon: 'motion',
        name: b('Motion graphics', 'الموشن غرافيك'),
        text: b('Interfaces, cards and steps that move with the voice.', 'واجهات وبطاقات وخطوات تتحرك مع الشرح.'),
      },
      {
        icon: 'wear',
        name: b('Wardrobe replacement', 'تغيير اللباس'),
        text: b('A thobe and a vest in place of a shirt and jeans.', 'ثوب وسترة بدل القميص والجينز.'),
      },
      {
        icon: 'social',
        name: b('Social design', 'تصميم السوشيال ميديا'),
        text: b('Key visuals and posts for the launch campaign.', 'منشورات حملة الإطلاق وصورها الرئيسية.'),
      },
    ],
  },

  // Mouad's role, as he gave it on 2026-12-26: set, filming, editing, lighting and colour.
  'ph-talk': {
    lead: b(
      'PH Talk is a health podcast by Laboratoires Frater-Razes with ASEPA. I took care of everything the camera sees: the set, the lighting and the filming, then the edit and the colour.',
      'PH Talk بودكاست صحي لمختبرات فراتر رازس مع ASEPA. توليتُ كل ما تراه الكاميرا: الديكور والإضاءة والتصوير، ثم المونتاج والتلوين.'
    ),
    tools: ['pr', 'ae'],
    parts: [
      {
        icon: 'set',
        name: b('Set design', 'الديكور'),
        text: b('Green velvet and dried flowers against a black wall.', 'مخمل أخضر وزهور مجففة أمام جدار أسود.'),
      },
      {
        icon: 'light',
        name: b('Lighting', 'الإضاءة'),
        text: b('Warm on the faces, with a cool edge behind them.', 'ضوء دافئ على الوجوه، وحافة باردة من خلفها.'),
      },
      {
        icon: 'shoot',
        name: b('Filming', 'التصوير'),
        text: b('Three angles: the guest, the host and the whole set.', 'ثلاث زوايا: الضيف والمحاور والمشهد العام.'),
      },
      {
        icon: 'edit',
        name: b('Editing', 'المونتاج'),
        text: b('Full episodes, then vertical cuts for the phone.', 'حلقات كاملة، ثم مقاطع طولية للهاتف.'),
      },
      {
        icon: 'colour',
        name: b('Colour', 'التلوين'),
        text: b('Deep blacks, natural skin and a rich green.', 'أسود عميق، وبشرة طبيعية، وأخضر غني.'),
      },
    ],
  },

  saad: {
    lead: b(
      'A commercial film for Essaad, a medical diagnostic centre. I handled the whole production, from directing and filming to the final cut.',
      'فيلم إعلاني لمركز السعد للتشخيص الطبي. توليتُ إنتاجه كاملًا، من الإخراج والتصوير إلى النسخة النهائية.'
    ),
    tools: [],
    parts: [
      {
        icon: 'direct',
        name: b('Direction', 'الإخراج'),
        text: b(
          'Faces and small details that show the wait and the care.',
          'وجوه وتفاصيل تنقل انتظار المريض والعناية به.'
        ),
      },
      {
        icon: 'shoot',
        name: b('Filming', 'التصوير'),
        text: b('Quiet close-ups, and wide views of the centre.', 'لقطات قريبة هادئة، وأخرى واسعة للمركز.'),
      },
      {
        icon: 'light',
        name: b('Lighting', 'الإضاءة'),
        text: b('Soft white light that suits the place.', 'ضوء أبيض ناعم يليق بالمكان.'),
      },
      {
        icon: 'edit',
        name: b('Editing', 'المونتاج'),
        text: b('From the raw footage to the finished film.', 'من المادة الخام إلى الفيلم النهائي.'),
      },
      {
        icon: 'colour',
        name: b('Colour', 'التلوين'),
        text: b('Clean whites that let the blue and the tan stand out.', 'بياض نظيف يُبرز الأزرق والبني الفاتح.'),
      },
      {
        icon: 'motion',
        name: b('Graphics', 'الغرافيك'),
        text: b('Graphics set over the live footage.', 'عناصر غرافيكية فوق اللقطات المصوّرة.'),
      },
    ],
  },

  // Mouad's roles on the next three films, as he gave them on 2026-12-26.
  milkoss: {
    lead: b(
      'Two short commercials for Milkoss Choco by Hodna Lait. The tiger on the pack comes to life in a world of chocolate, and both films end on the product.',
      'إعلانان قصيران لميلكوس شوكو من «حضنة». يخرج نمر العلبة إلى عالم من الشوكولاتة، وينتهي كل إعلان عند المنتج.'
    ),
    tools: ['pr'],
    parts: [
      {
        icon: 'idea',
        name: b('Concept', 'الفكرة'),
        text: b('The character on the pack becomes the lead of the ad.', 'شخصية العلبة تصير بطلة الإعلان.'),
      },
      {
        icon: 'story',
        name: b('Scene creation', 'صناعة المشاهد'),
        text: b(
          'AI-generated frames where the tiger and the pack stay true to themselves.',
          'كادرات مولّدة بالذكاء الاصطناعي، بملامح ثابتة للنمر والعلبة.'
        ),
      },
      {
        icon: 'edit',
        name: b('Editing', 'المونتاج'),
        text: b(
          'A fast pace: the leap in 16 seconds, the first sip in 14.',
          'إيقاع سريع: القفزة في 16 ثانية، والرشفة الأولى في 14.'
        ),
      },
      {
        icon: 'sound',
        name: b('Sound mix', 'المزج الصوتي'),
        text: b('Balanced layers of sound behind every move.', 'طبقات صوت متوازنة تسند كل حركة.'),
      },
    ],
  },
  'blue-economy': {
    lead: b(
      'A 73-second safety film for the Économie Bleue programme in Algeria, which I produced in full from a finished script. It follows one accident at sea, then gives fishing crews five habits that prevent it.',
      'فيلم توعية من 73 ثانية لبرنامج الاقتصاد الأزرق في الجزائر، توليتُ إنتاجه كاملًا انطلاقًا من سيناريو جاهز. يتابع حادثًا واحدًا في البحر، ثم يقدّم لطواقم الصيد خمس عادات تمنعه.'
    ),
    tools: ['ae'],
    parts: [
      {
        icon: 'character',
        name: b('Character design', 'تصميم الشخصيات'),
        text: b('Mehdi and his crew keep one look in every shot.', 'مهدي وطاقمه بملامح ثابتة في كل لقطة.'),
      },
      {
        icon: 'story',
        name: b('Scenes', 'بناء المشاهد'),
        text: b(
          'The deck, the port and the hospital in one drawn style.',
          'السفينة والميناء والمستشفى بأسلوب رسم واحد.'
        ),
      },
      {
        icon: 'motion',
        name: b('Motion graphics', 'الموشن غرافيك'),
        text: b('A panel and an icon for each of the five habits.', 'لوحة وأيقونة لكل عادة من العادات الخمس.'),
      },
      {
        icon: 'edit',
        name: b('Editing', 'المونتاج'),
        text: b('From the accident to its prevention, in 73 seconds.', 'من الحادث إلى الوقاية منه في 73 ثانية.'),
      },
      {
        icon: 'voice',
        name: b('Sound', 'الصوت'),
        text: b('Narration in Algerian Arabic, with French subtitles.', 'تعليق باللهجة الجزائرية، مع ترجمة فرنسية.'),
      },
    ],
  },
  // Mouad's roles, as he gave them on 2026-12-26: filming, editing and graphics. The year is on the page on purpose: it is an older film.
  insudale: {
    lead: b(
      'A film I made in 2023 for the public group Saidal, about the insulin it produces in Constantine. I took care of the filming, the editing and the motion graphics. A single yellow line enters the plant and passes through every stage, up to the finished vial.',
      'فيلم أنجزتُه سنة 2023 لمجمع صيدال العمومي، عن الأنسولين الذي ينتجه في قسنطينة. توليتُ التصوير والمونتاج والموشن غرافيك. خيط أصفر واحد يدخل المصنع ويمر بكل مرحلة، حتى القارورة الجاهزة.'
    ),
    tools: ['ae', 'pr'],
    parts: [
      {
        icon: 'shoot',
        name: b('Filming', 'التصوير'),
        text: b(
          'Corridors, filling lines and laboratory, inside the working plant.',
          'الممرات وخطوط التعبئة والمختبر، داخل المصنع أثناء العمل.'
        ),
      },
      {
        icon: 'edit',
        name: b('Editing', 'المونتاج'),
        text: b(
          'Each shot hands the line to the next, so the stages read as one movement.',
          'كل لقطة تسلّم الخيط للتالية، فتتصل المراحل في حركة واحدة.'
        ),
      },
      {
        icon: 'motion',
        name: b('Motion graphics', 'الموشن غرافيك'),
        text: b(
          'A line that leads the eye, a map and figures that arrive with the voice.',
          'خيط يقود العين، وخريطة وأرقام تصل مع التعليق.'
        ),
      },
      {
        icon: 'track',
        name: b('Camera tracking', 'تتبّع حركة الكاميرا'),
        text: b(
          'The line holds its place in the room while the camera moves.',
          'يثبت الخيط في مكانه داخل المصنع والكاميرا تتحرك.'
        ),
      },
    ],
  },
  clinkora: {
    lead: b(
      'A 99-second brand film for Clinkora, the cement project of Capital Al Sharq in Deir ez-Zor. It opens on a stone in an ancient wall and closes on the foundation stone of the plant.',
      'فيلم تعريفي من 99 ثانية لكلينكورا، مشروع الإسمنت من كابيتال الشرق في دير الزور. يبدأ بحجر في جدار أثري، وينتهي بحجر أساس المصنع.'
    ),
    tools: ['ae', 'ps', 'ai'],
    parts: [
      {
        icon: 'motion',
        name: b('Motion graphics', 'الموشن غرافيك'),
        text: b(
          'A map that lights up, bags that line up, type that enters with the scene.',
          'خريطة تضيء، وأكياس تصطف، وعبارات تدخل مع المشهد.'
        ),
      },
      {
        icon: 'edit',
        name: b('Editing', 'المونتاج'),
        text: b('Ruins, cities and the plant, joined in one story.', 'الآثار والمدن والمصنع في سرد واحد متصل.'),
      },
      {
        icon: 'voice',
        name: b('Voice-over', 'التعليق الصوتي'),
        text: b(
          'A generated Arabic voice that carries the story from start to finish.',
          'صوت عربي مولّد يقود السرد من البداية إلى النهاية.'
        ),
      },
      {
        icon: 'score',
        name: b('Music edit', 'الإعداد الموسيقي'),
        text: b('Music fitted to the pace of the voice and the picture.', 'موسيقى مضبوطة على إيقاع التعليق والصورة.'),
      },
    ],
  },

  youmid: {
    lead: b(
      'Ten pages in French, from who the agency is to where it can take you.',
      'عشر صفحات بالفرنسية، تبدأ بالتعريف بالوكالة وتنتهي عند وجهاتها.'
    ),
    tools: ['ai'],
    parts: [
      {
        icon: 'layout',
        name: b('Page design', 'تصميم الصفحات'),
        text: b(
          'One red band runs through the brochure, cover to cover.',
          'شريط أحمر واحد يصل الكتيّب من الغلاف إلى الغلاف.'
        ),
      },
      {
        icon: 'plane',
        name: b('Services', 'الخدمات'),
        text: b('Set around a plane that crosses the fold.', 'موزّعة حول طائرة تعبر الصفحتين.'),
      },
      {
        icon: 'map',
        name: b('The route', 'المسار'),
        text: b('A flight path that lands in Malaysia.', 'خط رحلة ينتهي في ماليزيا.'),
      },
      {
        icon: 'globe',
        name: b('Destinations', 'الوجهات'),
        text: b('Six regions of the world around one globe.', 'ست مناطق من العالم حول كرة أرضية واحدة.'),
      },
    ],
  },

  qatra: {
    lead: b(
      'A vertical film about desalinated water in Saudi Arabia, made for the phone: 22 seconds, nine places and a camera that never stops flying.',
      'فيلم طولي للهاتف عن الماء المحلّى في السعودية: 22 ثانية، وتسعة أماكن، وكاميرا لا تتوقف عن الطيران.'
    ),
    note: b('Social media video. Voice-over by ElevenLabs.', 'فيديو سوشل ميديا، والتعليق الصوتي من ElevenLabs.'),
    tools: ['blender', 'python'],
    parts: [
      {
        icon: 'idea',
        name: b('Concept', 'الفكرة'),
        text: b('An ordinary glass of water, and the long road behind it.', 'كأس ماء عادي، وخلفه طريق طويل.'),
      },
      {
        icon: 'cube',
        name: b('3D animation', 'التحريك ثلاثي الأبعاد'),
        text: b('1,344 frames, rendered in Cycles at 60 a second.', '1344 كادرًا بمحرك Cycles، بسرعة 60 في الثانية.'),
      },
      {
        icon: 'plane',
        name: b('Camera', 'حركة الكاميرا'),
        text: b('It flies like a drone, from one gate to the next.', 'تطير كالدرون، من بوابة إلى التي تليها.'),
      },
      {
        icon: 'design',
        name: b('Lettering', 'الكلمات'),
        text: b('Each word is an object that stands in the scene.', 'كل كلمة مجسّم يقف داخل المشهد.'),
      },
      {
        icon: 'sound',
        name: b('Sound', 'الصوت'),
        text: b('Every drop is heard the moment it lands.', 'كل قطرة تُسمع لحظة سقوطها.'),
      },
    ],
  },
  'nuqta-app': {
    tools: ['blender', 'python'],
    parts: [
      {
        icon: 'idea',
        name: b('Concept', 'الفكرة'),
        text: b('A fictional app, and one debt settled in 30 seconds.', 'تطبيق خيالي، ودَين يُسدَّد في 30 ثانية.'),
      },
      {
        icon: 'cube',
        name: b('3D animation', 'التحريك ثلاثي الأبعاد'),
        text: b('One unbroken take: 900 frames, rendered in Cycles.', 'لقطة واحدة متصلة: 900 كادر بمحرك Cycles.'),
      },
      {
        icon: 'screen',
        name: b('Interface design', 'تصميم الواجهات'),
        text: b('Layla sends in English, Omar receives in Arabic.', 'ليلى ترسل بالإنجليزية، وعمر يستلم بالعربية.'),
      },
      {
        icon: 'sound',
        name: b('Sound', 'الصوت'),
        text: b('Every hit is heard on the frame it lands.', 'كل ارتطام يُسمع في لحظة وقوعه.'),
      },
    ],
  },
  'other-line': {
    note: b('Voice-over by ElevenLabs.', 'التعليق الصوتي من ElevenLabs.'),
    tools: ['ae'],
    parts: [
      {
        icon: 'idea',
        name: b('Concept', 'الفكرة'),
        text: b('A question everyone has asked at the till.', 'سؤال خطر لكل من وقف أمام صندوق الدفع.'),
      },
      {
        icon: 'design',
        name: b('Design', 'التصميم'),
        text: b('Flat shapes, shaded with light and grain.', 'أشكال بسيطة يجسّمها الضوء والملمس.'),
      },
      {
        icon: 'motion',
        name: b('2D animation', 'التحريك ثنائي الأبعاد'),
        text: b('Lines that move and stall with the narration.', 'طوابير تتقدم وتتوقف مع التعليق.'),
      },
      {
        icon: 'score',
        name: b('Original score', 'اللحن الأصلي'),
        text: b('An instrument for each line, until they play as one.', 'آلة لكل طابور، حتى تعزفا لحنًا واحدًا.'),
      },
    ],
  },
  radd: {
    lead: b(
      'A 44-second launch film for a fictional inbox. One message turns into thousands, and one reply brings the count back to zero.',
      'فيلم إطلاق من 44 ثانية لمنصة رسائل خيالية. رسالة واحدة تصير آلاف الرسائل، وردّ واحد يعيد العدد إلى الصفر.'
    ),
    tools: ['js'],
    parts: [
      {
        icon: 'idea',
        name: b('Concept', 'الفكرة'),
        text: b('An invented product, with its name, mark and story.', 'منتج خيالي باسمه وشعاره وقصته.'),
      },
      {
        icon: 'screen',
        name: b('Interface design', 'تصميم الواجهات'),
        text: b('Every screen drawn twice: Arabic and English.', 'كل شاشة مرسومة مرتين: بالعربية والإنجليزية.'),
      },
      {
        icon: 'code',
        name: b('Animation in code', 'التحريك بالكود'),
        text: b('2,640 frames, each one drawn by code.', '2,640 كادرًا، كل واحد منها مرسوم بالكود.'),
      },
    ],
  },
};

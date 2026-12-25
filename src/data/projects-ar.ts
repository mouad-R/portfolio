// Arabic text for projects, keyed by slug.
// Kept separate from projects.ts so saving from /admin never overwrites it.
// A project without an entry here simply shows its English text in Arabic mode.

export interface ProjectAr {
  title?: string;
  category?: string;
  role?: string;
  specs?: string;
  description?: string;
}

export const projectsAr: Record<string, ProjectAr> = {
  'nuqta-app': {
    title: 'نقطة',
    category: 'فيلم إطلاق تطبيق، مشروع مفاهيمي',
    role: 'الفكرة والتحريك ثلاثي الأبعاد والصوت',
    specs: 'Blender، تصميم الواجهات، تصميم صوتي',
    description:
      'فيلم ثلاثي الأبعاد من 30 ثانية لـ«نقطة»، تطبيق مالي خيالي لدول الخليج. نقطة تقفز من آخر جملة مزعجة، وتصير زر الإرسال، وتوصل المبلغ، ثم تعود وتنهي الموضوع.',
  },
  'other-line': {
    title: 'الطابور الآخر',
    category: 'فيلم شرح متحرك، مشروع شخصي',
    role: 'الفكرة والتصميم والتحريك',
    specs: 'After Effects، تحريك ثنائي الأبعاد، لحن أصلي',
    description: 'فيلم شرح من 50 ثانية: لماذا يتحرك الطابور الآخر أسرع دائماً؟ والحل البسيط: طابور واحد للجميع.',
  },
  radd: {
    title: 'ردّ',
    category: 'فيلم إطلاق منتج رقمي، مشروع مفاهيمي',
    role: 'الفكرة والتصميم والتحريك',
    specs: 'موشن ثنائي الأبعاد، تصميم الواجهات، تحريك بالكود',
    description:
      'فيلم إطلاق من 44 ثانية لـ«ردّ»، منصة خيالية تجيب العملاء بلغتهم. رسالة واحدة تصير آلاف الرسائل، وردّ واحد يعيد العدد إلى الصفر.',
  },
  'smart-land': {
    title: 'Smart Land Group',
    category: 'ملف تعريفي وهوية بصرية',
    role: 'مصمم جرافيك',
    description: 'تصميم الملف التعريفي لشركة Smart Land Group المتخصصة في تطوير وتشغيل المدن الصناعية.',
  },
  saad: {
    title: 'مشروع سعد',
    category: 'فيلم إعلاني، إخراج وتصوير',
    role: 'إنتاج كامل من البداية إلى النهاية',
    specs: 'إخراج، تصوير، إضاءة، مونتاج، تلوين، جرافيك',
    description:
      'فيلم إعلاني أنجزته بالكامل من البداية إلى النهاية: الإخراج والتصوير والإضاءة والمونتاج والتلوين والجرافيك.',
  },
};

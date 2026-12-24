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
  'smart-land': {
    title: 'Smart Land Group',
    category: 'ملف تعريفي وهوية بصرية',
    role: 'مصمم جرافيك',
    description: 'تصميم الملف التعريفي لشركة Smart Land Group المتخصصة في تطوير وتشغيل المدن الصناعية.',
  },
  saad: {
    title: 'مشروع سعد',
    category: 'فيلم إعلاني — إخراج وتصوير',
    role: 'إنتاج كامل من البداية إلى النهاية',
    specs: 'إخراج · تصوير · إضاءة · مونتاج · تلوين · جرافيك',
    description:
      'فيلم إعلاني أنجزته بالكامل من البداية إلى النهاية: الإخراج والتصوير والإضاءة والمونتاج والتلوين والجرافيك.',
  },
  'nuqta-app': {
    title: 'نقطة',
    category: 'فيلم إطلاق تطبيق، مشروع مفاهيمي',
    role: 'الفكرة والتحريك ثلاثي الأبعاد والصوت',
    specs: 'Blender، تصميم الواجهات، تصميم صوتي',
    description:
      'فيلم ثلاثي الأبعاد من 30 ثانية لـ«نقطة»، تطبيق مالي خيالي لدول الخليج. نقطة تقفز من آخر جملة مزعجة، وتصير زر الإرسال، وتوصل المبلغ، ثم تعود وتنهي الموضوع.',
  },
};

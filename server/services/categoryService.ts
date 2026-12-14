import type { LocalCategory } from '../../src/types/safka.ts';

export const LOCAL_CATEGORIES: LocalCategory[] = [
  { slug: 'electronics', nameAr: 'إلكترونيات', nameEn: 'Electronics', iconKey: 'electronics' },
  { slug: 'home', nameAr: 'المنزل والمطبخ', nameEn: 'Home & Kitchen', iconKey: 'home' },
  { slug: 'beauty', nameAr: 'الجمال والعناية', nameEn: 'Beauty & Care', iconKey: 'beauty' },
  { slug: 'fitness', nameAr: 'رياضة ولياقة', nameEn: 'Sports & Fitness', iconKey: 'fitness' },
  { slug: 'accessories', nameAr: 'إكسسوارات', nameEn: 'Accessories', iconKey: 'accessories' },
  { slug: 'gaming', nameAr: 'ألعاب', nameEn: 'Gaming', iconKey: 'gaming' },
  { slug: 'general', nameAr: 'منتجات متنوعة', nameEn: 'General', iconKey: 'general' },
];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  electronics: [
    'سماعة', 'سماعات', 'بلوتوث', 'شاحن', 'باور بانك', 'ساعة ذكية', 'كابل', 'اسبيكر', 'مكبر صوت',
    'كاميرا', 'راوتر', 'ماوس', 'كيبورد', 'usb', 'earbuds', 'headphone', 'speaker', 'watch', 'power bank',
    'charger', 'bluetooth', 'smart', 'wireless', 'مروحة', 'تليفون', 'موبايل', 'جراب', 'سكوتر', 'scooter',
  ],
  home: [
    'مطبخ', 'منزل', 'منظم', 'كوب', 'مج', 'ترمس', 'مقلاة', 'خلاط', 'عصارة', 'مكنسة', 'مصباح', 'إضاءة',
    'لمبة', 'فوطة', 'بطانية', 'مفرش', 'حامل', 'رف', 'kitchen', 'home', 'lamp', 'blender', 'organizer',
    'تنظيف', 'بخار', 'مكواة',
  ],
  beauty: [
    'شعر', 'بشرة', 'مجفف', 'استشوار', 'مكواة شعر', 'سيروم', 'كريم', 'عطر', 'ماكينة حلاقة', 'فرشاة',
    'تجميل', 'عناية', 'beauty', 'hair', 'skin', 'trimmer', 'shaver', 'dryer',
  ],
  fitness: [
    'رياضة', 'لياقة', 'جيم', 'دمبل', 'حبل', 'مشد', 'حزام', 'رياضي', 'fitness', 'gym', 'sport', 'yoga',
    'dumbbell', 'massage', 'مساج',
  ],
  accessories: [
    'شنطة', 'حقيبة', 'محفظة', 'نظارة', 'ساعة يد', 'خاتم', 'سلسلة', 'إكسسوار', 'bag', 'wallet', 'sunglasses',
    'accessory', 'backpack',
  ],
  gaming: [
    'ألعاب', 'جيمنج', 'دراع', 'يد تحكم', 'بلايستيشن', 'جيم باد', 'gaming', 'gamepad', 'controller', 'rgb',
  ],
};

/**
 * Local category classification layer (Safka Public API does not expose a dedicated categories endpoint).
 */
export function inferLocalCategory(name: string, description?: string): LocalCategory {
  const haystack = `${name} ${description || ''}`.toLowerCase();
  for (const cat of LOCAL_CATEGORIES) {
    if (cat.slug === 'general') continue;
    const keywords = CATEGORY_KEYWORDS[cat.slug] || [];
    if (keywords.some((kw) => haystack.includes(kw.toLowerCase()))) {
      return cat;
    }
  }
  return LOCAL_CATEGORIES[LOCAL_CATEGORIES.length - 1];
}

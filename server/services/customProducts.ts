import type { SafkaProduct } from '../../src/types/safka.ts';
import { LOCAL_CATEGORIES } from './categoryService.ts';

const electronicsCategory = LOCAL_CATEGORIES[0];

export const CUSTOM_STORE_PRODUCTS: SafkaProduct[] = [
  {
    _id: 'winner-sky-e10',
    name: 'سكوتر كهربائي Winner Sky E10 بقوة 1200 وات',
    barcode: 'SKY-E10-1200W',
    sale_price: 24000,
    description: [
      'المواصفات الأساسية',
      '• محرك قوي بقدرة 1200 وات لأداء ثابت على الطرق المختلفة',
      '• بطارية 48 فولت عالية الكفاءة',
      '• سرعة قصوى تصل إلى 60 كم/س على العداد',
      '• إطارات عريضة 10 بوصة مخصصة للطرق الوعرة (off-road)',
      '',
      'المميزات والتجهيزات',
      '• تعليق مزدوج أمامي (سوستتين) لامتصاص المطبات وراحة أكبر في القيادة',
      '• مقعد مريح قابل للفك والتركيب بسهولة حسب رغبتك',
      '• كشافان أماميان بإضاءة LED قوية للرؤية الليلية',
      '• فرامل قرص أمامية وخلفية لاستجابة أسرع وأمان أعلى',
      '• شاشة عداد رقمية واضحة لعرض السرعة والبيانات',
      '• سكوتر جديد بالكامل ومرفق بصور حقيقية للسكوتر نفسه',
    ].join('\n'),
    image: '/assets/products/winner-sky-e10/full.webp',
    images: [
      '/assets/products/winner-sky-e10/full.webp',
      '/assets/products/winner-sky-e10/side.webp',
      '/assets/products/winner-sky-e10/rear.webp',
      '/assets/products/winner-sky-e10/front.webp',
      '/assets/products/winner-sky-e10/lights.webp',
      '/assets/products/winner-sky-e10/dash.webp',
      '/assets/products/winner-sky-e10/street.webp',
      '/assets/products/winner-sky-e10/night.webp',
      '/assets/products/winner-sky-e10/detail.webp',
    ],
    properties: [
      {
        _id: 'winner-sky-e10-std',
        key: 'الإصدار',
        value: 'جديد - 1200 وات / 48 فولت (بمقعد قابل للفك)',
        sale_price: 24000,
        is_available: true,
      },
    ],
    faqs: [
      {
        _id: 'sky-e10-faq-1',
        question: 'هل السكوتر جديد أم مستعمل؟',
        answer: 'السكوتر جديد بالكامل، وجميع الصور المعروضة هي صور حقيقية للسكوتر نفسه.',
      },
      {
        _id: 'sky-e10-faq-2',
        question: 'هل المقعد قابل للفك والتركيب؟',
        answer: 'نعم، يمكن فك المقعد وتركيبه بسهولة في أي وقت.',
      },
      {
        _id: 'sky-e10-faq-3',
        question: 'ما هي أقصى سرعة وقوة المحرك؟',
        answer: 'يأتي بمحرك 1200 وات مع بطارية 48 فولت وتصل السرعة القصوى على العداد إلى 60 كم/س.',
      },
      {
        _id: 'sky-e10-faq-4',
        question: 'هل يناسب الطرق المصرية والمطبات؟',
        answer: 'نعم، يتميز بتعليق أمامي مزدوج وإطارات عريضة 10 بوصة off-road لامتصاص المطبات وثبات أعلى.',
      },
    ],
    is_active: true,
    hasAvailableStock: true,
    pricing: {
      supplierPrice: 0,
      suggestedPrice: 24000,
      commission: null,
      parseStatus: 'parsed_suggested_only',
      displayStatus: 'suggested_available',
      discountBadge: null,
      rawNote: null,
    },
    category: electronicsCategory,
  },
];

export function findCustomProductById(productId: string): SafkaProduct | null {
  return CUSTOM_STORE_PRODUCTS.find((p) => p._id === productId) || null;
}

export function mergeCustomProducts(products: SafkaProduct[]): SafkaProduct[] {
  if (process.env.SAFKA_API_BASE_URL?.includes('127.0.0.1')) {
    return products;
  }
  const customIds = new Set(CUSTOM_STORE_PRODUCTS.map((p) => p._id));
  const filtered = products.filter((p) => !customIds.has(p._id));
  return [...CUSTOM_STORE_PRODUCTS, ...filtered];
}

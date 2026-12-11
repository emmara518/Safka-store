import type { LocalCategory, SafkaProduct } from '../types/safka';

export interface CategoryCampaign {
  slug: string;
  titleAr: string;
  copyAr: string;
  productCount: number;
  category: LocalCategory;
  spotlightProduct: SafkaProduct | null;
}

export interface HomepageMerchandising {
  featuredDeal: SafkaProduct | null;
  discoveryProducts: SafkaProduct[];
  categoryCampaigns: CategoryCampaign[];
}

const CAMPAIGN_EDITORIAL_COPY: Array<{
  slug: string;
  titleAr: string;
  copyAr: string;
}> = [
  {
    slug: 'electronics',
    titleAr: 'تكنولوجيا تستاهل',
    copyAr: 'أجهزة ذكية وإلكترونيات عملية بأسعار واضحة وضمان معاينة قبل الاستلام.',
  },
  {
    slug: 'home',
    titleAr: 'اختيارات للمنزل',
    copyAr: 'أدوات ومستلزمات للمنزل والمطبخ تضيف راحة وتنظيمًا لروتينك اليومي.',
  },
  {
    slug: 'beauty',
    titleAr: 'اهتم بنفسك',
    copyAr: 'مستلزمات العناية الشخصية والجمال المختارة للاستخدام اليومي الموثوق.',
  },
  {
    slug: 'fitness',
    titleAr: 'نشاط وحركة',
    copyAr: 'معدات وإكسسوارات رياضية تساعدك على الحفاظ على لياقتك في البيت أو النادي.',
  },
  {
    slug: 'accessories',
    titleAr: 'إكسسوارات تكمل يومك',
    copyAr: 'إضافات عملية ومقتنيات يومية بتصميم عصري وقيمة حقيقية مقابل السعر.',
  },
  {
    slug: 'gaming',
    titleAr: 'تجربة ألعاب أقوى',
    copyAr: 'ملحقات وأدوات جيمنج تمنحك أداءً ثابتًا واستجابة أسرع.',
  },
];

function isMerchandisingReady(product: SafkaProduct): boolean {
  return (
    product.is_active &&
    product.hasAvailableStock &&
    product.pricing.suggestedPrice !== null &&
    Boolean(product.image && product.image.trim().length > 0)
  );
}

function scoreFeaturedCandidate(product: SafkaProduct): number {
  let score = 0;
  if (isMerchandisingReady(product)) score += 100;
  if (product.pricing.discountBadge) score += 30;
  if (product.images.length >= 3) score += 12;
  else if (product.images.length >= 2) score += 6;
  if (product.description && product.description.trim().length > 40) score += 8;
  if (product.faqs.length > 0) score += 4;
  return score;
}

export function selectFeaturedDeal(products: SafkaProduct[]): SafkaProduct | null {
  const ready = products.filter(isMerchandisingReady);
  if (ready.length === 0) return null;

  const ranked = [...ready].sort((a, b) => scoreFeaturedCandidate(b) - scoreFeaturedCandidate(a));
  return ranked[0] ?? null;
}

export function selectDiscoveryProducts(
  products: SafkaProduct[],
  excludeIds: ReadonlySet<string>,
  limit = 12
): SafkaProduct[] {
  const picked: SafkaProduct[] = [];
  const seen = new Set<string>(excludeIds);

  for (const item of products) {
    if (picked.length >= limit) break;
    if (!item.is_active) continue;
    if (seen.has(item._id)) continue;
    seen.add(item._id);
    picked.push(item);
  }

  return picked;
}

export function buildCategoryCampaigns(
  categories: Array<LocalCategory & { count: number }>,
  products: SafkaProduct[],
  excludeIds: ReadonlySet<string>,
  limit = 4
): CategoryCampaign[] {
  const campaigns: CategoryCampaign[] = [];
  const localUsed = new Set<string>(excludeIds);

  for (const template of CAMPAIGN_EDITORIAL_COPY) {
    if (campaigns.length >= limit) break;
    const categoryMeta = categories.find((c) => c.slug === template.slug && c.count > 0);
    if (!categoryMeta) continue;

    const categoryProducts = products.filter(
      (p) => p.category.slug === template.slug && isMerchandisingReady(p)
    );
    const freshProduct = categoryProducts.find((p) => !localUsed.has(p._id)) ?? null;
    if (freshProduct) {
      localUsed.add(freshProduct._id);
    }

    campaigns.push({
      slug: template.slug,
      titleAr: template.titleAr,
      copyAr: template.copyAr,
      productCount: categoryMeta.count,
      category: {
        slug: categoryMeta.slug,
        nameAr: categoryMeta.nameAr,
        nameEn: categoryMeta.nameEn,
        iconKey: categoryMeta.iconKey,
      },
      spotlightProduct: freshProduct ?? categoryProducts[0] ?? null,
    });
  }

  return campaigns;
}

export function buildHomepageMerchandising(
  products: SafkaProduct[],
  categories: Array<LocalCategory & { count: number }>,
  discoveryLimit = 12
): HomepageMerchandising {
  const featuredDeal = selectFeaturedDeal(products);

  const featuredSet = new Set<string>();
  if (featuredDeal) {
    featuredSet.add(featuredDeal._id);
  }

  const discoveryProducts = selectDiscoveryProducts(products, featuredSet, discoveryLimit);

  const campaignExclude = new Set<string>(featuredSet);
  for (const item of discoveryProducts) {
    campaignExclude.add(item._id);
  }
  const categoryCampaigns = buildCategoryCampaigns(categories, products, campaignExclude, 4);

  return {
    featuredDeal,
    discoveryProducts,
    categoryCampaigns,
  };
}

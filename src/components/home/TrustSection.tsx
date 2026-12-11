import React from 'react';
import { Eye, Headphones, PhoneCall, RefreshCw, Truck } from 'lucide-react';
import { SectionHeader } from '../SectionHeader';

const TRUST_ITEMS = [
  {
    icon: PhoneCall,
    title: 'تأكيد سريع للطلب',
    description: 'تأكيد طلبك هاتفيًا أو عبر واتساب قبل التجهيز والشحن.',
  },
  {
    icon: Truck,
    title: 'توصيل للمحافظات',
    description: 'أسعار شحن واضحة ومحددة حسب محافظتك في صفحة الطلب.',
  },
  {
    icon: Eye,
    title: 'المعاينة قبل الدفع',
    description: 'ادفع نقدًا عند الاستلام بعد فحص الشحنة والتأكد منها.',
  },
  {
    icon: RefreshCw,
    title: 'استبدال خلال 14 يوم',
    description: 'سياسة استبدال واسترجاع واضحة وفق ضوابط الجودة.',
  },
  {
    icon: Headphones,
    title: 'خدمة عملاء مباشرة',
    description: 'دعم فوري للاستفسار أو تتبع طلبك برقم الطلب التسلسلي.',
  },
];

export function TrustSection() {
  return (
    <section aria-labelledby="trust-section-heading" className="space-y-4">
      <SectionHeader
        id="trust-section-heading"
        title="تسوق بثقة مع الصفقة"
        subtitle="خطوات واضحة من تأكيد الطلب حتى المعاينة والاستلام"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {TRUST_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-4 space-y-2"
            >
              <Icon className="w-5 h-5 text-[#FF7900]" />
              <h3 className="text-sm font-extrabold text-[#171717]">{item.title}</h3>
              <p className="text-xs text-[#777777] leading-relaxed">{item.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

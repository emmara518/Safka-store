import React from 'react';
import { MessageCircle } from 'lucide-react';
import { AppLink } from '../lib/router';
import { POLICY_LINKS, PRIMARY_NAV } from './BrandHeader';
import { SafkaLogo } from './SafkaLogo';

export function BrandFooter() {
  return (
    <footer className="bg-[#171717] text-white mt-12 border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <SafkaLogo variant="light" compact />
          <p className="text-sm text-neutral-400 leading-relaxed">
            متجر الصفقة الإلكتروني للتسوق الذكي بأسعار واضحة وتوصيل لمحافظات مصر مع
            المعاينة قبل الدفع عند الاستلام.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white mb-3">التسوق السريع</h3>
          <ul className="space-y-2 text-sm text-neutral-400">
            {PRIMARY_NAV.map((item) => (
              <li key={item.to}>
                <AppLink to={item.to} className="hover:text-[#FF7900] transition-colors">
                  {item.label}
                </AppLink>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white mb-3">المساعدة والسياسات</h3>
          <ul className="space-y-2 text-sm text-neutral-400">
            {POLICY_LINKS.map((item) => (
              <li key={item.to}>
                <AppLink to={item.to} className="hover:text-[#FF7900] transition-colors">
                  {item.label}
                </AppLink>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white">تواصل مع خدمة العملاء</h3>
          <p className="text-sm text-neutral-400 leading-relaxed">
            للاستفسارات السريعة أو متابعة طلبك عبر واتساب أو صفحة تتبع الطلب:
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="https://wa.me/201007627721"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-[#FF7900] hover:bg-[#E66D00] text-white text-xs font-extrabold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>واتساب الصفقة</span>
            </a>
            <AppLink
              to="/contact"
              className="inline-flex items-center min-h-[40px] px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold transition-colors"
            >
              تواصل معنا
            </AppLink>
          </div>
        </div>
      </div>

      <div className="border-t border-neutral-800 py-4 px-4 sm:px-6 text-center text-xs text-neutral-500">
        جميع الحقوق محفوظة © {new Date().getFullYear()} الصفقة | SAFKA
      </div>
    </footer>
  );
}

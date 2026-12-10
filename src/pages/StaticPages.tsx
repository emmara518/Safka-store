import React, { useState } from 'react';
import { ChevronDown, Mail, MessageSquare, Phone } from 'lucide-react';
import { Button } from '../components/ui';
import { useRouter } from '../lib/router';

export type StaticPageSlug =
  | 'about'
  | 'contact'
  | 'shipping'
  | 'returns'
  | 'faq'
  | 'privacy'
  | 'terms';

const STATIC_FAQ_ITEMS = [
  {
    q: 'ما هي طريقة الدفع المتاحة حاليًا؟',
    a: 'نوفر في الإصدار الحالي الدفع نقدًا عند الاستلام (COD) بعد معاينة الشحنة مع مندوب التوصيل.',
  },
  {
    q: 'كم تستغرق مدة التوصيل؟',
    a: 'تتراوح مدة التوصيل عادة بين 2 إلى 5 أيام عمل حسب المحافظة وتوفر المنتج في المخزن.',
  },
  {
    q: 'كيف يمكنني تتبع طلبي؟',
    a: 'يمكنك تتبع حالة الطلب في أي وقت عبر صفحة "تتبع الطلب" باستخدام الرقم التسلسلي الذي يصلك فور تأكيد الطلب.',
  },
  {
    q: 'هل يمكن تعديل أو إلغاء الطلب بعد إرساله؟',
    a: 'يتم التواصل معك هاتفيًا لتأكيد الطلب قبل الشحن، ويمكنك حينها تأكيد أي تعديل أو إلغاء الطلب مباشرة.',
  },
];

export function StaticContentPage({ page }: { page: StaticPageSlug }) {
  const { navigate } = useRouter();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactSent, setContactSent] = useState(false);

  if (page === 'about') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <h1 className="text-2xl font-extrabold text-[#171717]">من نحن</h1>
        <div className="rounded-2xl border border-[#E8E8E8] bg-white p-6 space-y-4 text-sm sm:text-base text-neutral-700 leading-relaxed">
          <p>
            <strong>الصفقة | SAFKA</strong> هو متجر إلكتروني مصري يركز على تقديم منتجات مختارة
            بأسعار واضحة وتجربة شراء بسيطة وموثوقة من الهاتف أو الكمبيوتر.
          </p>
          <p>
            نرتبط مباشرة بأنظمة التجهيز والشحن المعتمدة لعرض التوافر الفعلي للمنتجات والمواصفات،
            مع توفير الدفع عند الاستلام والتوصيل لمختلف محافظات الجمهورية.
          </p>
        </div>
      </div>
    );
  }

  if (page === 'shipping') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <h1 className="text-2xl font-extrabold text-[#171717]">سياسة الشحن</h1>
        <div className="rounded-2xl border border-[#E8E8E8] bg-white p-6 space-y-4 text-sm sm:text-base text-neutral-700 leading-relaxed">
          <p>
            يتم احتساب تكلفة الشحن تلقائيًا وفق المحافظة والمدينة المختارة في صفحة إتمام الطلب
            اعتمادًا على قائمة أسعار الشحن المعتمدة.
          </p>
          <ul className="list-disc pr-5 space-y-2">
            <li>التوصيل متاح لجميع المحافظات المفعلة في قائمة الشحن.</li>
            <li>يتم التواصل مع العميل هاتفيًا لتأكيد العنوان وموعد الاستلام قبل خروج الشحنة.</li>
            <li>تستغرق عملية التوصيل عادة من يومين إلى 5 أيام عمل حسب المنطقة.</li>
          </ul>
        </div>
      </div>
    );
  }

  if (page === 'returns') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <h1 className="text-2xl font-extrabold text-[#171717]">سياسة الاستبدال والاسترجاع</h1>
        <div className="rounded-2xl border border-[#E8E8E8] bg-white p-6 space-y-4 text-sm sm:text-base text-neutral-700 leading-relaxed">
          <p>
            نلتزم بضمان حق العميل في الاستبدال أو الاسترجاع خلال 14 يومًا من تاريخ الاستلام في
            حالة وجود عيب صناعة أو عدم مطابقة المنتج للمواصفات المطلوبة.
          </p>
          <ul className="list-disc pr-5 space-y-2">
            <li>يجب أن يكون المنتج في حالته الأصلية مع العبوة والملحقات كاملة.</li>
            <li>يُرجى الاحتفاظ برقم الطلب التسلسلي لتسهيل مراجعة الطلب ومتابعة حالة الاستبدال.</li>
          </ul>
        </div>
      </div>
    );
  }

  if (page === 'faq') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <h1 className="text-2xl font-extrabold text-[#171717]">الأسئلة الشائعة</h1>
        <div className="space-y-3">
          {STATIC_FAQ_ITEMS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-[#E8E8E8] bg-white overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-right font-bold text-sm sm:text-base text-[#171717] cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-neutral-500 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <div className="px-5 pb-4 pt-2 border-t border-[#E8E8E8] text-sm text-neutral-600 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (page === 'privacy') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <h1 className="text-2xl font-extrabold text-[#171717]">سياسة الخصوصية</h1>
        <div className="rounded-2xl border border-[#E8E8E8] bg-white p-6 space-y-4 text-sm sm:text-base text-neutral-700 leading-relaxed">
          <p>
            تُستخدم بيانات العميل (الاسم، رقم الهاتف، العنوان) حصريًا لغرض تأكيد الطلب وتوصيله
            ومتابعة حالته، ولا يتم عرض بيانات العملاء الشخصية في صفحات التتبع العامة دون
            التحقق من رقم الهاتف.
          </p>
        </div>
      </div>
    );
  }

  if (page === 'terms') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <h1 className="text-2xl font-extrabold text-[#171717]">الشروط والأحكام</h1>
        <div className="rounded-2xl border border-[#E8E8E8] bg-white p-6 space-y-4 text-sm sm:text-base text-neutral-700 leading-relaxed">
          <p>
            باستخدامك لمتجر الصفقة وإتمام الطلب، فإنك تقر بصحة بيانات التواصل وعنوان التوصيل
            المُدخلة. تخضع الأسعار وتوافر المنتجات للتحقق اللحظي قبل اعتماد الطلب نهائيًا.
          </p>
        </div>
      </div>
    );
  }

  // Contact page
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <h1 className="text-2xl font-extrabold text-[#171717]">تواصل معنا</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-5 space-y-2">
          <Phone className="w-5 h-5 text-[#FF7900]" />
          <h2 className="font-bold text-sm text-[#171717]">دعم الطلبات</h2>
          <p className="text-xs text-neutral-600">
            للاستفسار عن حالة طلب حالي يمكنك استخدام صفحة تتبع الطلب بالرقم التسلسلي.
          </p>
          <Button size="sm" variant="secondary" onClick={() => navigate('/track')}>
            الانتقال لتتبع الطلب
          </Button>
        </div>
        <div className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-5 space-y-2">
          <Mail className="w-5 h-5 text-[#FF7900]" />
          <h2 className="font-bold text-sm text-[#171717]">خدمة العملاء</h2>
          <p className="text-xs text-neutral-600">
            متاحون للرد على استفسارات الشحن والاستبدال يوميًا من 10 صباحًا حتى 10 مساءً.
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setContactSent(true);
        }}
        className="rounded-2xl border border-[#E8E8E8] bg-white p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#FF7900]" />
          <h2 className="font-extrabold text-sm text-[#171717]">أرسل استفسارك</h2>
        </div>
        <input
          type="text"
          required
          placeholder="الاسم"
          className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] px-3 text-sm"
        />
        <input
          type="tel"
          required
          dir="ltr"
          placeholder="01xxxxxxxxx"
          className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] px-3 text-sm text-left"
        />
        <textarea
          required
          rows={3}
          placeholder="اكتب رسالتك أو رقم الطلب..."
          className="w-full rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] p-3 text-sm"
        />
        {contactSent ? (
          <p className="text-sm font-bold text-[#16834A]">
            تم استلام رسالتك، سيتواصل معك فريق خدمة العملاء قريبًا.
          </p>
        ) : (
          <Button type="submit" variant="primary" size="md">
            إرسال الرسالة
          </Button>
        )}
      </form>
    </div>
  );
}

export function NotFoundPage() {
  const { navigate } = useRouter();
  return (
    <div className="max-w-lg mx-auto px-4 pt-12 text-center space-y-4">
      <p className="font-en text-5xl font-extrabold text-[#FF7900] tabular-nums">404</p>
      <h1 className="text-xl font-extrabold text-[#171717]">الصفحة غير موجودة</h1>
      <p className="text-sm text-neutral-600">
        الرابط الذي تحاول الوصول إليه غير متاح أو تم نقله.
      </p>
      <div className="pt-2">
        <Button variant="primary" size="md" onClick={() => navigate('/')}>
          العودة للرئيسية
        </Button>
      </div>
    </div>
  );
}

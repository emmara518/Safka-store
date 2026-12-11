import React from 'react';
import { AppLink } from '../lib/router';

export function HeroBanner() {
  return (
    <section
      aria-label="أبرز عروض الصفقة"
      className="relative w-full overflow-hidden bg-[#121212]"
    >
      <h1 className="sr-only">
        الصفقة | SAFKA — مش أي عرض صفقة.. إحنا بندورلك على الصفقة الصح
      </h1>

      <AppLink
        to="/products"
        aria-label="تسوق الآن — الصفقة SAFKA"
        className="group relative block w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900] focus-visible:ring-inset"
      >
        {/* Desktop & Tablet Layered Composition (Exact Cutout Sprites Moving Independently) */}
        <div className="hidden md:block relative w-full aspect-[1774/728] overflow-hidden">
          <img
            src="/assets/hero/parts/studio-backdrop.webp"
            alt=""
            width={1774}
            height={728}
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />

          <img
            src="/assets/hero/parts/left-showcase.png"
            alt="تشكيلة منتجات الصفقة"
            width={682}
            height={523}
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="safka-layer-left-showcase absolute object-contain pointer-events-none select-none"
          />

          <img
            src="/assets/hero/parts/right-gift-bag.png"
            alt="هدايا وعروض حصرية من الصفقة"
            width={469}
            height={455}
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="safka-layer-right-gift-bag absolute object-contain pointer-events-none select-none"
          />

          <img
            src="/assets/hero/parts/flying-bag.png"
            alt="حقيبة عروض الصفقة السريعة"
            width={425}
            height={200}
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="safka-layer-flying-bag absolute object-contain pointer-events-none select-none"
          />

          <img
            src="/assets/hero/parts/brand-lockup.png"
            alt="الصفقة — مش أي عرض صفقة.. إحنا بندورلك على الصفقة الصح"
            width={575}
            height={346}
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="safka-layer-brand-lockup absolute object-contain pointer-events-none select-none"
          />

          <img
            src="/assets/hero/parts/trust-strip.png"
            alt="عروض حصرية · خصومات حقيقية · أحدث الصفقات · تنبيهات بالعروض"
            width={982}
            height={62}
            decoding="async"
            referrerPolicy="no-referrer"
            className="safka-layer-trust-strip absolute object-contain pointer-events-none select-none"
          />
        </div>

        {/* Mobile Layered Composition (Separate Cutout Images Arranged Crisp & Legible) */}
        <div className="md:hidden relative w-full px-3 pt-4 pb-3 overflow-hidden">
          <img
            src="/assets/hero/parts/studio-backdrop.webp"
            alt=""
            width={1774}
            height={728}
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />

          <div className="relative z-10 flex flex-col items-center gap-2.5">
            <img
              src="/assets/hero/parts/flying-bag.png"
              alt="حقيبة عروض الصفقة السريعة"
              width={425}
              height={200}
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="safka-mobile-flying-bag w-[42%] max-w-[165px] h-auto object-contain pointer-events-none select-none"
            />

            <img
              src="/assets/hero/parts/brand-lockup.png"
              alt="الصفقة — مش أي عرض صفقة.. إحنا بندورلك على الصفقة الصح"
              width={575}
              height={346}
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="safka-mobile-brand-lockup w-[76%] max-w-[300px] h-auto object-contain pointer-events-none select-none"
            />

            <div className="w-full grid grid-cols-12 items-end gap-2 pt-1">
              <div className="col-span-7 flex justify-center">
                <img
                  src="/assets/hero/parts/left-showcase.png"
                  alt="تشكيلة منتجات الصفقة"
                  width={682}
                  height={523}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="safka-mobile-left-showcase w-full h-auto object-contain pointer-events-none select-none"
                />
              </div>
              <div className="col-span-5 flex justify-center">
                <img
                  src="/assets/hero/parts/right-gift-bag.png"
                  alt="هدايا وعروض حصرية من الصفقة"
                  width={469}
                  height={455}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="safka-mobile-right-gift-bag w-full h-auto object-contain pointer-events-none select-none"
                />
              </div>
            </div>

            <img
              src="/assets/hero/parts/trust-strip.png"
              alt="عروض حصرية · خصومات حقيقية · أحدث الصفقات · تنبيهات بالعروض"
              width={982}
              height={62}
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-[96%] max-w-[380px] h-auto object-contain pt-1 pointer-events-none select-none"
            />
          </div>
        </div>

        {/* Synchronized Motion-Graphics Overlay Layers (Screen-blended, pointer-events-none) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen"
        >
          <span className="safka-hero-bag-aura absolute rounded-full blur-xl" />
          <span className="safka-hero-podium-glow absolute rounded-full blur-md" />
          <span className="safka-hero-percent-pulse absolute rounded-full blur-md" />
          <span className="safka-hero-gift-glow absolute rounded-full blur-xl" />

          <span className="safka-hero-streak-1 absolute hidden md:block" />
          <span className="safka-hero-streak-2 absolute hidden md:block" />
          <span className="safka-hero-streak-3 absolute hidden md:block" />

          <span className="safka-hero-spark-1 absolute w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FF7900] shadow-[0_0_14px_#FF7900]" />
          <span className="safka-hero-spark-2 absolute w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#FFB347] shadow-[0_0_12px_#FF7900]" />
          <span className="safka-hero-spark-3 absolute w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FF7900] shadow-[0_0_14px_#FF7900]" />
          <span className="safka-hero-spark-4 absolute w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#FFD27D] shadow-[0_0_12px_#FF7900]" />
          <span className="safka-hero-spark-5 absolute w-2 h-2 rounded-full bg-[#FF7900]/90 shadow-[0_0_14px_#FF7900]" />

          <span className="safka-hero-sheen absolute inset-y-0 w-1/3" />
        </div>
      </AppLink>
    </section>
  );
}

export const HeroCarousel = HeroBanner;

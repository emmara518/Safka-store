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
        {/* Base Artwork Layer with Continuous Kinetic Motion & Rhythmic Micro-Vibrations */}
        <img
          src="/assets/aistudio/file_000000001cc4821080e7a919ac38c2c0_75165eb6.png"
          alt="الصفقة | SAFKA — مش أي عرض صفقة.. إحنا بندورلك على الصفقة الصح"
          width={1774}
          height={887}
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="safka-hero-image-stage w-full h-auto block transition-[filter] duration-300"
        />

        {/* Synchronized Motion-Graphics Overlay Layers (Screen-blended, pointer-events-none) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen"
        >
          {/* Ambient Glowing Pulses Over Bag, Podium, % Badge & Gift Box */}
          <span className="safka-hero-bag-aura absolute rounded-full blur-xl" />
          <span className="safka-hero-podium-glow absolute rounded-full blur-md" />
          <span className="safka-hero-percent-pulse absolute rounded-full blur-md" />
          <span className="safka-hero-gift-glow absolute rounded-full blur-xl" />

          {/* Kinetic Motion Speed Streaks Behind Flying Shopping Bag */}
          <span className="safka-hero-streak-1 absolute" />
          <span className="safka-hero-streak-2 absolute" />
          <span className="safka-hero-streak-3 absolute" />

          {/* Floating Orange Sparks & Kinetic Twinkles */}
          <span className="safka-hero-spark-1 absolute w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FF7900] shadow-[0_0_14px_#FF7900]" />
          <span className="safka-hero-spark-2 absolute w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#FFB347] shadow-[0_0_12px_#FF7900]" />
          <span className="safka-hero-spark-3 absolute w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FF7900] shadow-[0_0_14px_#FF7900]" />
          <span className="safka-hero-spark-4 absolute w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#FFD27D] shadow-[0_0_12px_#FF7900]" />
          <span className="safka-hero-spark-5 absolute w-2 h-2 rounded-full bg-[#FF7900]/90 shadow-[0_0_14px_#FF7900]" />

          {/* Diagonal Commercial Light Sheen Sweep */}
          <span className="safka-hero-sheen absolute inset-y-0 w-1/3" />
        </div>
      </AppLink>
    </section>
  );
}

export const HeroCarousel = HeroBanner;

import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark' | 'icon';
  compact?: boolean;
}

/**
 * Reusable BrandLogo combining the SAFKA SVG brand symbol with
 * editable Tajawal Arabic and Poppins English typography.
 */
export function BrandLogo({ variant = 'dark', compact = false }: BrandLogoProps) {
  const symbolSize = compact ? 34 : 40;

  if (variant === 'icon') {
    return (
      <img
        src="/assets/brand/safka-symbol.svg"
        alt="الصفقة SAFKA"
        width={symbolSize}
        height={symbolSize}
        referrerPolicy="no-referrer"
        className="shrink-0"
      />
    );
  }

  const wordColor = variant === 'light' ? 'text-white' : 'text-[#171717]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        width={symbolSize}
        height={symbolSize}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="16" width="8" height="2.6" rx="1.3" fill="#FF7900" />
        <rect x="0" y="22.5" width="10" height="2.6" rx="1.3" fill="#FF7900" />
        <rect x="4" y="29" width="6" height="2.6" rx="1.3" fill="#FF7900" />
        <path
          d="M21 14V11.5C21 8.46243 23.4624 6 26.5 6C29.5376 6 32 8.46243 32 11.5V14"
          stroke={variant === 'light' ? '#FFFFFF' : '#171717'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M14 15.5C14 14.1193 15.1193 13 16.5 13H38.5C39.8807 13 41 14.1193 41 15.5L43 37.5C43 40.5376 40.5376 43 37.5 43H17.5C14.4624 43 12 40.5376 12 37.5L14 15.5Z"
          fill="#FF7900"
        />
        <g transform="translate(27 28) rotate(-18)">
          <rect x="-8" y="-5.5" width="16" height="11" rx="2.5" fill="#FFFFFF" />
          <circle cx="-3.5" cy="-1.5" r="1.4" fill="#FF7900" />
          <circle cx="3.5" cy="1.8" r="1.4" fill="#FF7900" />
          <path d="M-3 3L3 -2.5" stroke="#FF7900" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      </svg>

      <span className="inline-flex flex-col items-center leading-none">
        <span className={`text-xl font-extrabold tracking-tight ${wordColor}`}>
          الصفقة
        </span>
        <span className="font-en text-[9px] font-bold tracking-[0.14em] mt-0.5 text-[#FF7900]">
          — SAFKA —
        </span>
      </span>
    </span>
  );
}

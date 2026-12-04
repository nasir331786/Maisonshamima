import React, { useState } from 'react';

interface BrandWordmarkProps {
  variant?: 'compact' | 'crest' | 'editorial';
  tone?: 'dark' | 'light';
  showDescriptor?: boolean;
  showTagline?: boolean;
  className?: string;
}

export function BrandWordmark({
  variant = 'compact',
  tone = 'dark',
  showDescriptor = false,
  showTagline = false,
  className = '',
}: BrandWordmarkProps) {
  const primaryColor = tone === 'light' ? 'text-[#F8F4EC]' : 'text-[#14120F]';
  const secondaryColor = tone === 'light' ? 'text-[#E8DCC8]' : 'text-[#594630]';

  if (variant === 'crest') {
    return (
      <div className={`inline-flex flex-col items-center text-center ${className}`}>
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-[#C2A477]/70" aria-hidden="true" />
          <span
            className="text-sm text-[#C2A477]"
            style={{ fontFamily: 'var(--font-arabic)' }}
          >
            شَمِيمَة
          </span>
          <span className="h-px w-8 bg-[#C2A477]/70" aria-hidden="true" />
        </div>
        <p
          className={`mt-2 font-display text-lg tracking-[0.34em] ${primaryColor}`}
          dir="ltr"
        >
          MAISON SHAMIMA
        </p>
        {showDescriptor && (
          <p className={`eyebrow mt-1.5 text-[0.58rem] ${secondaryColor}`}>
            LUXURY ABAYA COUTURE
          </p>
        )}
        {showTagline && (
          <p className="mt-1.5 font-display text-sm italic text-[#C2A477]">
            The Art of Timeless Elegance
          </p>
        )}
      </div>
    );
  }

  if (variant === 'editorial') {
    return (
      <div
        className={`inline-flex flex-col items-center border border-[#C2A477]/35 px-7 py-5 text-center ${className}`}
      >
        <p className={`eyebrow text-[0.56rem] ${secondaryColor}`}>
          LUXURY ABAYA COUTURE
        </p>
        <p
          className={`mt-2 font-display text-2xl tracking-[0.28em] sm:text-3xl ${primaryColor}`}
          dir="ltr"
        >
          MAISON SHAMIMA
        </p>
        <div className="my-2.5 flex items-center gap-2.5">
          <span className="h-px w-6 bg-[#C2A477]/65" aria-hidden="true" />
          <span
            className="text-sm text-[#C2A477]"
            style={{ fontFamily: 'var(--font-arabic)' }}
          >
            شَمِيمَة
          </span>
          <span className="h-px w-6 bg-[#C2A477]/65" aria-hidden="true" />
        </div>
        {showTagline && (
          <p className={`eyebrow text-[0.54rem] ${secondaryColor}`}>
            THE ART OF TIMELESS ELEGANCE
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col items-center text-center leading-none ${className}`}>
      <span
        className={`block font-display text-lg tracking-[0.22em] sm:text-2xl sm:tracking-[0.28em] ${primaryColor}`}
        dir="ltr"
      >
        MAISON SHAMIMA
      </span>
      <span
        className="mt-1 block text-xs text-[#C2A477]"
        style={{ fontFamily: 'var(--font-arabic)' }}
      >
        شَمِيمَة
      </span>
      {showDescriptor && (
        <span className={`eyebrow mt-1.5 text-[0.52rem] ${secondaryColor}`}>
          LUXURY ABAYA COUTURE
        </span>
      )}
    </div>
  );
}

interface LuxuryImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallbackTitle?: string;
}

export function LuxuryImage({
  src,
  alt,
  fallbackTitle,
  className = '',
  ...rest
}: LuxuryImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackTitle || 'Maison Shamima creation'}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E8DCC8] via-[#F8F4EC] to-[#E8DCC8] p-6 text-center text-[#14120F] ${className}`}
      >
        <BrandWordmark variant="crest" tone="dark" />
        {(fallbackTitle || alt) && (
          <p className="mt-4 font-display text-sm tracking-wide text-[#29211C]">
            {fallbackTitle || alt}
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
}

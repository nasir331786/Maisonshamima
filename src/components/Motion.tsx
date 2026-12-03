import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LuxuryImage } from './BrandWordmark';

gsap.registerPlugin(ScrollTrigger);

export function Reveal({
  children,
  className = '',
  delay = 0,
  immediate = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.85,
          delay: delay / 1000,
          ease: [0.16, 1, 0.3, 1],
        }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.82,
        delay: delay / 1000,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SilkCurtainReveal({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { clipPath: 'inset(6% 0% 6% 0%)', opacity: 0.65, scale: 1.03 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          scale: 1,
          duration: 1.15,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        }
      );
    }, ref);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      {children}
    </div>
  );
}

export function SectionHeading({
  label,
  title,
  className = '',
  light = false,
}: {
  label: string;
  title: string;
  className?: string;
  light?: boolean;
}) {
  const lineRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const line = lineRef.current;
    if (!line || reduced) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        line,
        { scaleX: 0, transformOrigin: 'center' },
        {
          scaleX: 1,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: line,
            start: 'top 90%',
            once: true,
          },
        }
      );
    }, lineRef);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <div className={`text-center ${className}`}>
      <p className={`eyebrow ${light ? 'text-[#C2A477]' : 'text-[#806747]'}`}>{label}</p>
      <h2
        className={`mt-4 font-display text-3xl leading-tight sm:text-4xl md:text-5xl ${
          light ? 'text-[#F8F4EC]' : 'text-[#14120F]'
        }`}
      >
        {title}
      </h2>
      <div ref={lineRef} className="hairline mx-auto mt-6" />
    </div>
  );
}

export type ButtonVariant = 'dark' | 'light' | 'outline' | 'ghost-light' | 'ghost-dark';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  dark: 'bg-[#14120F] text-[#F8F4EC] hover:bg-[#C2A477] hover:text-[#14120F]',
  light: 'bg-[#F8F4EC] text-[#14120F] hover:bg-[#C2A477] hover:text-[#14120F]',
  outline:
    'border border-[#14120F] text-[#14120F] hover:bg-[#C2A477] hover:border-[#C2A477] hover:text-[#14120F]',
  'ghost-light':
    'border border-[#F8F4EC]/60 text-[#F8F4EC] hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F]',
  'ghost-dark':
    'border border-[#D4D0C8] text-[#14120F] hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F]',
};

export function luxButtonClass(variant: ButtonVariant = 'dark', extra = ''): string {
  return `eyebrow inline-flex items-center justify-center px-8 py-4 whitespace-nowrap shrink-0 transition-all duration-300 active:scale-[0.985] cursor-pointer ${VARIANT_CLASSES[variant]} ${extra}`.trim();
}

export function LuxButton({
  to,
  children,
  variant = 'dark',
  className = '',
  onClick,
}: {
  to: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <Link to={to} onClick={onClick} className={luxButtonClass(variant, className)}>
      {children}
    </Link>
  );
}

export function PageHero({
  label,
  title,
  intro,
  image,
  arabicWord,
}: {
  label: string;
  title: string;
  intro?: string;
  image?: string;
  arabicWord?: string;
}) {
  if (image) {
    return (
      <section className="relative h-[58vh] min-h-[400px] overflow-hidden bg-[#14120F]">
        <LuxuryImage
          src={image}
          alt={title}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[center_25%] transition-transform duration-[2000ms] ease-out"
        />
        <div className="absolute inset-0" style={{ background: 'var(--overlay-hero)' }} />
        <div className="relative mx-auto flex h-full max-w-4xl flex-col items-center justify-end px-6 pb-14 text-center text-[#F8F4EC] md:pb-16">
          <Reveal immediate>
            {arabicWord && (
              <p
                className="text-xl text-[#C2A477]"
                style={{ fontFamily: 'var(--font-arabic)' }}
              >
                {arabicWord}
              </p>
            )}
            <p className="eyebrow mt-2 text-[#E8DCC8]">{label}</p>
            <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl md:text-6xl">
              {title}
            </h1>
            {intro && (
              <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#F8F4EC]/85">
                {intro}
              </p>
            )}
          </Reveal>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-6 pt-20 pb-12 text-center md:pt-28">
      <Reveal immediate>
        <p className="eyebrow text-[#806747]">{label}</p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-[#14120F] sm:text-5xl md:text-6xl">
          {title}
        </h1>
        <div className="hairline mx-auto mt-6" />
        {intro && (
          <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-[#806747] md:text-base">
            {intro}
          </p>
        )}
      </Reveal>
    </section>
  );
}

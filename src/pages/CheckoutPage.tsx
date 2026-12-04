import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  ABAYA_SIZES,
  buildWhatsAppUrl,
  formatUSD,
  INTERNATIONAL_REGIONS,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore, type BagLine } from '../context/StoreContext';
import { BrandWordmark, LuxuryImage } from '../components/BrandWordmark';
import { luxButtonClass, PageHero } from '../components/Motion';

interface ConfirmedOrderResponse {
  id: string;
  reference: string;
  createdAt: string;
  status: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    country: string;
    city: string;
    postalCode: string;
    address: string;
  };
  paymentMethod: string;
  notes?: string;
  currencyCode: string;
  subtotalUsd: number;
  discountCode?: string | null;
  discountAmountUsd?: number;
  totalUsd?: number;
  formattedTotal: string;
  items: Array<{
    slug: string;
    name: string;
    size: string;
    qty: number;
    colour: string;
    colourCode: string;
    unitPriceUsd: number;
    lineTotalUsd: number;
    customisationNote?: string;
  }>;
}

const PAYMENT_METHODS = [
  {
    id: 'Private Concierge Invoice & Encrypted Card Link',
    title: {
      en: 'Private Concierge Invoice & Encrypted Card Link',
      ar: 'فاتورة العميلات الخاصّات ورابط دفع إلكتروني مشفّر',
    },
    subtitle: {
      en: 'Receive a bespoke digital checkout invoice in your preferred currency immediately upon confirmation.',
      ar: 'استلمي فاتورة دفع إلكترونية مشفّرة بعملتكِ المفضّلة فور تأكيد الطلب.',
    },
  },
  {
    id: 'Direct Bank Wire Transfer',
    title: {
      en: 'Direct Bank Wire Transfer',
      ar: 'تحويل بنكي مباشر للدار',
    },
    subtitle: {
      en: 'Ideal for high-value couture & bridal orders with dedicated atelier priority scheduling.',
      ar: 'مثالي لطلبات الأزياء الفاخرة والزفاف مع أولوية تجهيز في المشغل.',
    },
  },
  {
    id: 'Cash on Delivery (UAE & GCC)',
    title: {
      en: 'Cash on Delivery (UAE & GCC)',
      ar: 'الدفع عند الاستلام (الإمارات ودول الخليج)',
    },
    subtitle: {
      en: 'Available for verified UAE & GCC residences with complimentary private courier hand-off.',
      ar: 'متاح في الإمارات ودول الخليج مع خدمة التوصيل الشخصي المجاني.',
    },
  },
] as const;

const COD_PAYMENT_ID = 'Cash on Delivery (UAE & GCC)';
const GCC_REGION_CODES = new Set(['AE', 'SA', 'KW', 'QA', 'BH', 'OM']);
const GCC_COUNTRY_REGEX =
  /\b(ae|sa|kw|qa|bh|om|uae|united arab emirates|dubai|abu dhabi|sharjah|ajman|fujairah|ras al khaimah|umm al quwain|saudi|saudi arabia|ksa|riyadh|jeddah|dammam|kuwait|qatar|doha|bahrain|manama|oman|muscat|gcc)\b/i;

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const FIELD_INPUT =
  'mt-1.5 w-full border border-[#E8DCC8] bg-white/75 px-3.5 py-2.5 text-sm text-[#14120F] outline-none transition-colors focus:border-[#C2A477] placeholder:text-[#594630]/70';

export function CheckoutPage() {
  const { t, pick } = useLang();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    lines,
    clearBag,
    expressBuyLine,
    setExpressBuyLine,
    profile,
    regionCode,
    setRegionCode,
    currencyCode,
    formatPrice,
    addEnquiry,
    whatsappConfig,
    previewMemoryCache,
    showToast,
    getProductBySlugLive,
    refreshCatalog,
  } = useStore();

  const isExpressMode =
    Boolean(expressBuyLine) && (searchParams.get('mode') === 'express' || lines.length === 0);

  const [expressQty, setExpressQty] = useState<number>(expressBuyLine?.qty ?? 1);
  useEffect(() => {
    if (expressBuyLine) {
      setExpressQty(expressBuyLine.qty);
    }
  }, [expressBuyLine]);

  const checkoutLines: BagLine[] = useMemo(() => {
    if (expressBuyLine && (searchParams.get('mode') === 'express' || lines.length === 0)) {
      return [{ ...expressBuyLine, qty: expressQty }];
    }
    return lines;
  }, [expressBuyLine, expressQty, lines, searchParams]);

  const activeRegion =
    INTERNATIONAL_REGIONS.find((r) => r.code === regionCode) ?? INTERNATIONAL_REGIONS[0];

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState(activeRegion.name.en);
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0].id);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderResponse | null>(null);

  const [promoInput, setPromoInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    title: string;
    discountType: 'percentage' | 'fixed';
    value: number;
    discountAmountUsd: number;
  } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoChecking, setPromoChecking] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName((prev) => prev || profile.full_name || '');
      setEmail((prev) => prev || profile.email || '');
      setPhone((prev) => prev || profile.phone || '');
      setAddress((prev) => prev || profile.address || '');
      if (profile.country) {
        setCountry((prev) => (prev === activeRegion.name.en ? profile.country : prev));
      }
    }
  }, [profile, activeRegion.name.en]);

  const handleRegionChange = (nextCode: string) => {
    setRegionCode(nextCode);
    const nextReg = INTERNATIONAL_REGIONS.find((r) => r.code === nextCode);
    if (nextReg) {
      setCountry(nextReg.name.en);
    }
  };

  const isCodEligible =
    GCC_REGION_CODES.has(regionCode) || GCC_COUNTRY_REGEX.test(country);

  useEffect(() => {
    if (!isCodEligible && paymentMethod === COD_PAYMENT_ID) {
      setPaymentMethod(PAYMENT_METHODS[0].id);
    }
  }, [isCodEligible, paymentMethod]);

  const subtotalUsd = useMemo(
    () =>
      checkoutLines.reduce((sum, item) => {
        const p = getProductBySlugLive(item.slug);
        return sum + (p?.price ?? 0) * item.qty;
      }, 0),
    [checkoutLines, getProductBySlugLive]
  );

  const discountUsd = appliedDiscount ? Math.min(subtotalUsd, appliedDiscount.discountAmountUsd) : 0;
  const finalTotalUsd = Math.max(0, subtotalUsd - discountUsd);

  const handleApplyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setPromoError(null);
    setPromoChecking(true);
    try {
      const res = await fetch('/api/storefront/discounts/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotalUsd }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        discount?: {
          code: string;
          title: string;
          discountType: 'percentage' | 'fixed';
          value: number;
          discountAmountUsd: number;
        };
      };
      if (!res.ok || !data.ok || !data.discount) {
        setAppliedDiscount(null);
        setPromoError(data.error || 'Unable to apply privilege code.');
        return;
      }
      setAppliedDiscount(data.discount);
      showToast('Privilege code applied', data.discount.code);
    } catch {
      setPromoError('Unable to validate code right now.');
    } finally {
      setPromoChecking(false);
    }
  };

  const buildCustomNote = (item: BagLine) =>
    [
      item.customisation?.garmentRegion
        ? `Layer: ${item.customisation.garmentRegion}`
        : '',
      item.customisation?.previewReference
        ? `Preview Ref: ${item.customisation.previewReference}`
        : '',
      item.customisation?.isCustomColourRequest
        ? 'Custom Colour Request'
        : '',
      item.customisation?.embellishment,
      item.customisation?.sleeve,
      item.customisation?.length,
      item.customisation?.notes,
    ]
      .filter(Boolean)
      .join(' · ');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg(t('invalidEmail'));
      return;
    }
    if (!phone.trim() || phone.trim().length < 6) {
      setErrorMsg('Please provide a valid phone or WhatsApp number for delivery coordination.');
      return;
    }
    if (!country.trim() || !city.trim() || !address.trim() || address.trim().length < 5) {
      setErrorMsg('Please complete your destination country, city, and full street address.');
      return;
    }
    if (checkoutLines.length === 0) {
      setErrorMsg('Your selection is currently empty.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customer: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          country: country.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          address: address.trim(),
        },
        paymentMethod,
        discountCode: appliedDiscount?.code || undefined,
        notes: notes.trim(),
        currencyCode,
        items: checkoutLines.map((line) => {
          const p = getProductBySlugLive(line.slug);
          return {
            slug: line.slug,
            size: line.size,
            qty: line.qty,
            colour: line.colour || p?.colour || 'Signature',
            colourCode: line.colourCode || line.customisation?.colourCode || '#E8DCC8',
            customisationNote: buildCustomNote(line),
          };
        }),
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        order?: ConfirmedOrderResponse;
      };

      if (!res.ok || !data.ok || !data.order) {
        setErrorMsg(data.error || 'Unable to confirm order at this moment. Please verify your details.');
        return;
      }

      const confirmed = data.order;
      setConfirmedOrder(confirmed);

      addEnquiry(
        'order',
        {
          name: confirmed.customer.fullName,
          email: confirmed.customer.email,
          phone: confirmed.customer.phone,
          country: confirmed.customer.country,
          destination: `${confirmed.customer.city}, ${confirmed.customer.country}`,
          subtotal: formatUSD(confirmed.subtotalUsd),
          items: confirmed.items
            .map(
              (item) =>
                `${item.name} (${item.colour} ${item.colourCode}, ${item.size} × ${item.qty})`
            )
            .join('; '),
          message: `Direct Order (${confirmed.paymentMethod}) · ${confirmed.customer.address}${
            confirmed.customer.postalCode ? ` (${confirmed.customer.postalCode})` : ''
          }${confirmed.notes ? ` · Notes: ${confirmed.notes}` : ''}`,
        },
        confirmed.reference
      );

      if (isExpressMode) {
        setExpressBuyLine(null);
      } else {
        clearBag();
      }
      void refreshCatalog();
      showToast(`${t('orderConfirmedTitle')} · ${confirmed.reference}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setErrorMsg('Network interruption while confirming your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const conciergeHref = buildWhatsAppUrl(
      [
        `Hello Maison Shamima Atelier, I have placed my direct website order.`,
        `Order Reference: ${confirmedOrder.reference}`,
        `Name: ${confirmedOrder.customer.fullName}`,
        `Destination: ${confirmedOrder.customer.city}, ${confirmedOrder.customer.country}`,
        `Payment Method: ${confirmedOrder.paymentMethod}`,
        `Total: ${confirmedOrder.formattedTotal} (${formatUSD(confirmedOrder.subtotalUsd)} USD)`,
        ...confirmedOrder.items.map(
          (i) =>
            `• ${i.name} — Shade: ${i.colour} (${i.colourCode}), Size: ${i.size} × ${i.qty}`
        ),
      ].join('\n'),
      whatsappConfig.contactNumber
    );

    return (
      <>
        <PageHero
          label={t('orderConfirmedEyebrow')}
          title={`${t('orderConfirmedTitle')} · ${confirmedOrder.reference}`}
          intro={t('orderConfirmedMessage')}
        />

        <section className="mx-auto max-w-4xl px-6 pb-28 md:px-8">
          <div className="border border-[#C2A477] bg-[#F8F4EC] p-7 shadow-sm sm:p-12">
            <div className="flex flex-col items-center border-b border-[#E8DCC8] pb-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center border border-[#C2A477] bg-[#14120F] text-[#C2A477]">
                <Check className="h-6 w-6" />
              </div>
              <BrandWordmark variant="compact" tone="dark" className="mt-5" />
              <p className="eyebrow mt-4 text-[#594630]">{t('orderConfirmedEyebrow')}</p>
              <h2 className="mt-2 font-display text-3xl text-[#14120F]" dir="ltr">
                {confirmedOrder.reference}
              </h2>
              <p className="mt-2 tabular-nums text-xs text-[#594630]">
                {new Date(confirmedOrder.createdAt).toLocaleString()} · Status: Preparing Atelier Dispatch
              </p>
            </div>

            <div className="mt-8 grid gap-8 border-b border-[#E8DCC8] pb-8 text-sm md:grid-cols-2">
              <div>
                <p className="eyebrow text-[0.58rem] text-[#594630]">{t('shippingDetailsLabel')}</p>
                <p className="mt-2 font-medium text-[#14120F]" dir="ltr">
                  {confirmedOrder.customer.fullName}
                </p>
                <p className="mt-1 text-xs text-[#594630]" dir="ltr">
                  {confirmedOrder.customer.email} · {confirmedOrder.customer.phone}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#29211C]" dir="ltr">
                  {confirmedOrder.customer.address}
                  <br />
                  {confirmedOrder.customer.city}
                  {confirmedOrder.customer.postalCode ? ` ${confirmedOrder.customer.postalCode}` : ''}
                  , {confirmedOrder.customer.country}
                </p>
              </div>
              <div>
                <p className="eyebrow text-[0.58rem] text-[#594630]">{t('paymentMethodLabel')}</p>
                <p className="mt-2 text-sm text-[#14120F]">{confirmedOrder.paymentMethod}</p>
                <p className="mt-2 text-xs text-[#594630]">
                  {t('complimentaryExpressShipping')} · {t('complimentaryPackaging')}
                </p>
                {confirmedOrder.notes && (
                  <p className="mt-2 text-xs italic text-[#594630]" dir="ltr">
                    Note: {confirmedOrder.notes}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-8">
              <p className="eyebrow mb-4 text-[0.58rem] text-[#594630]">
                {t('orderSummaryTitle')}
              </p>
              <ul className="divide-y divide-[#E8DCC8] border-y border-[#E8DCC8]">
                {confirmedOrder.items.map((item, idx) => (
                  <li
                    key={`${item.slug}-${item.size}-${item.colour}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-lg text-[#14120F]" dir="ltr">
                        {item.name}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#594630]">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full border border-[#14120F]/20"
                          style={{ background: item.colourCode }}
                        />
                        <span>
                          {item.colour} ({item.colourCode}) · Size {item.size} × {item.qty}
                        </span>
                      </p>
                      {item.customisationNote && (
                        <p className="mt-1 text-[0.7rem] text-[#594630]" dir="ltr">
                          {item.customisationNote}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 tabular-nums text-sm font-medium text-[#14120F]">
                      {formatUSD(item.lineTotalUsd)} USD
                    </p>
                  </li>
                ))}
              </ul>

              {typeof confirmedOrder.discountAmountUsd === 'number' &&
                confirmedOrder.discountAmountUsd > 0 && (
                  <div className="mt-4 flex items-baseline justify-between text-xs text-[#594630]">
                    <span>Privilege Code ({confirmedOrder.discountCode})</span>
                    <span className="tabular-nums text-[#14120F]">
                      − {formatUSD(confirmedOrder.discountAmountUsd)} USD
                    </span>
                  </div>
                )}

              <div className="mt-6 flex items-baseline justify-between">
                <span className="eyebrow text-[#594630]">{t('orderTotalLabel')}</span>
                <div className="text-end">
                  <p className="tabular-nums font-display text-3xl text-[#14120F]">
                    {confirmedOrder.formattedTotal}
                  </p>
                  {confirmedOrder.currencyCode !== 'USD' && (
                    <p className="mt-0.5 tabular-nums text-xs text-[#594630]">
                      {formatUSD(confirmedOrder.totalUsd ?? confirmedOrder.subtotalUsd)} USD Base
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-3 print:hidden">
              <Link
                to={`/track-order?ref=${encodeURIComponent(confirmedOrder.reference)}`}
                className={luxButtonClass('outline')}
              >
                {t('trackOrder')}
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className={luxButtonClass('outline', 'gap-2')}
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{t('printReceipt')}</span>
              </button>
              <a
                href={conciergeHref}
                target="_blank"
                rel="noreferrer"
                className={luxButtonClass('outline')}
              >
                {t('continueWhatsApp')}
              </a>
              <Link to="/shop" className={luxButtonClass('dark')}>
                {t('continueShopping')}
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHero
        label={t('directCheckoutEyebrow')}
        title={t('directCheckoutTitle')}
        intro={t('directCheckoutSubtitle')}
      />

      <section className="mx-auto max-w-6xl px-6 pb-28 md:px-8">
        {checkoutLines.length === 0 ? (
          <div className="border border-[#E8DCC8] bg-[#F8F4EC] py-16 text-center">
            <BrandWordmark variant="crest" tone="dark" />
            <p className="mt-6 text-sm text-[#594630]">{t('bagEmpty')}</p>
            <Link to="/shop" className={luxButtonClass('dark', 'mt-8')}>
              {t('ctaDiscover')}
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-12 lg:grid-cols-12">
            {/* Left: Delivery & Payment Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-8 border border-[#E8DCC8] bg-[#F8F4EC] p-6 sm:p-10 lg:col-span-7"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8DCC8] pb-3">
                  <h2 className="font-display text-2xl text-[#14120F]">
                    {t('shippingDetailsLabel')}
                  </h2>
                  <span className="eyebrow flex items-center gap-1.5 text-[0.58rem] text-[#594630]">
                    <Lock className="h-3 w-3" /> Encrypted Atelier Checkout
                  </span>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 border border-[#8A2331]/40 bg-[#8A2331]/5 px-4 py-3 text-xs text-[#8A2331]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <label className="block text-xs text-[#14120F] sm:col-span-2">
                    <span className="eyebrow text-[0.58rem] text-[#594630]">
                      {t('formName')} *
                    </span>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Sheikha Al Maktoum"
                      className={FIELD_INPUT}
                    />
                  </label>

                  <label className="block text-xs text-[#14120F]">
                    <span className="eyebrow text-[0.58rem] text-[#594630]">
                      {t('formEmail')} *
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@domain.com"
                      className={FIELD_INPUT}
                    />
                  </label>

                  <label className="block text-xs text-[#14120F]">
                    <span className="eyebrow text-[0.58rem] text-[#594630]">
                      {t('formPhone')} *
                    </span>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+971 50 000 0000"
                      className={FIELD_INPUT}
                    />
                  </label>

                  <label className="block text-xs text-[#14120F]">
                    <span className="eyebrow text-[0.58rem] text-[#594630]">
                      {t('regionLabel')}
                    </span>
                    <select
                      value={regionCode}
                      onChange={(e) => handleRegionChange(e.target.value)}
                      className={FIELD_INPUT}
                    >
                      {INTERNATIONAL_REGIONS.map((r) => (
                        <option key={r.code} value={r.code}>
                          {pick(r.name)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-xs text-[#14120F]">
                    <span className="eyebrow text-[0.58rem] text-[#594630]">
                      {t('formCountry')} *
                    </span>
                    <input
                      type="text"
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className={FIELD_INPUT}
                    />
                  </label>

                  <label className="block text-xs text-[#14120F]">
                    <span className="eyebrow text-[0.58rem] text-[#594630]">
                      {t('cityLabel')} *
                    </span>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Dubai / Riyadh / London"
                      className={FIELD_INPUT}
                    />
                  </label>

                  <label className="block text-xs text-[#14120F]">
                    <span className="eyebrow text-[0.58rem] text-[#594630]">
                      {t('postalLabel')}
                    </span>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="Optional"
                      className={FIELD_INPUT}
                    />
                  </label>

                  <label className="block text-xs text-[#14120F] sm:col-span-2">
                    <span className="eyebrow text-[0.58rem] text-[#594630]">
                      {t('streetAddressLabel')} *
                    </span>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Villa / Residence / Street & District"
                      className={FIELD_INPUT}
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-[#E8DCC8] pt-7">
                <h2 className="font-display text-2xl text-[#14120F]">
                  {t('paymentMethodLabel')}
                </h2>
                <div className="mt-4 space-y-3" role="radiogroup" aria-label={t('paymentMethodLabel')}>
                  {PAYMENT_METHODS.filter(
                    (pm) => pm.id !== COD_PAYMENT_ID || isCodEligible
                  ).map((pm) => {
                    const selected = paymentMethod === pm.id;
                    return (
                      <label
                        key={pm.id}
                        className={`flex cursor-pointer items-start gap-3.5 border p-4 transition-colors ${
                          selected
                            ? 'border-[#C2A477] bg-[#E8DCC8]/40'
                            : 'border-[#E8DCC8] bg-white/60 hover:border-[#C2A477]/70'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={pm.id}
                          checked={selected}
                          onChange={() => setPaymentMethod(pm.id)}
                          className="mt-1 h-4 w-4 accent-[#14120F]"
                        />
                        <div>
                          <p className="text-sm font-medium text-[#14120F]">{pick(pm.title)}</p>
                          <p className="mt-1 text-xs leading-relaxed text-[#594630]">
                            {pick(pm.subtitle)}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
                {!isCodEligible && (
                  <p className="mt-3 text-xs text-[#594630]">{t('codGccNote')}</p>
                )}
              </div>

              <div className="border-t border-[#E8DCC8] pt-7">
                <label className="block text-xs text-[#14120F]">
                  <span className="eyebrow text-[0.58rem] text-[#594630]">
                    {t('orderNotesLabel')}
                  </span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Specific abaya length adjustments, preferred courier window, or gift presentation message."
                    className={`${FIELD_INPUT} resize-y`}
                  />
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className={luxButtonClass('dark', 'w-full py-4 text-[0.68rem]')}
                >
                  {submitting ? t('placingOrder') : `${t('placeDirectOrder')} · ${formatPrice(finalTotalUsd)}`}
                </button>
              </div>
            </form>

            {/* Right: Itemized Order Summary */}
            <aside className="border border-[#C2A477]/60 bg-[#E8DCC8]/25 p-6 sm:p-8 lg:sticky lg:top-24 lg:col-span-5">
              <div className="flex items-baseline justify-between border-b border-[#E8DCC8] pb-4">
                <h2 className="font-display text-2xl text-[#14120F]">
                  {t('orderSummaryTitle')}
                </h2>
                {isExpressMode && (
                  <button
                    type="button"
                    onClick={() => {
                      const slug = expressBuyLine?.slug;
                      setExpressBuyLine(null);
                      navigate(slug ? `/product/${slug}` : '/shop');
                    }}
                    className="text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F] cursor-pointer"
                  >
                    Cancel Express Buy
                  </button>
                )}
              </div>

              <ul className="divide-y divide-[#E8DCC8]">
                {checkoutLines.map((line, idx) => {
                  const product = getProductBySlugLive(line.slug);
                  if (!product) return null;
                  const shadeName = line.colour || product.colour;
                  const shadeHex =
                    line.colourCode || line.customisation?.colourCode || '#E8DCC8';
                  const matchedPreview = line.customisation?.previewReference
                    ? Object.values(previewMemoryCache).find(
                        (p) => p.reference === line.customisation?.previewReference
                      )
                    : undefined;
                  const thumbSrc = matchedPreview?.previewDataUrl || product.images[0];
                  const sizeSpec = ABAYA_SIZES.find((s) => s.code === line.size);

                  return (
                    <li
                      key={`${line.slug}-${line.size}-${shadeName}-${idx}`}
                      className="flex gap-4 py-5"
                    >
                      <div className="h-24 w-18 shrink-0 overflow-hidden border border-[#E8DCC8] bg-[#F8F4EC]">
                        <LuxuryImage
                          src={thumbSrc}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-display text-lg leading-snug text-[#14120F]" dir="ltr">
                            {product.name}
                          </p>
                          <p className="shrink-0 tabular-nums text-sm text-[#14120F]">
                            {formatPrice(product.price * line.qty)}
                          </p>
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#594630]">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full border border-[#14120F]/20"
                            style={{ background: shadeHex }}
                          />
                          <span>
                            {shadeName} ({shadeHex}) · {t('size')}: {line.size}
                          </span>
                        </p>
                        {sizeSpec && (
                          <p className="mt-0.5 text-[0.68rem] text-[#594630]">
                            Length {sizeSpec.lengthIn} ({sizeSpec.lengthCm})
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between text-xs text-[#594630]">
                          <span>
                            {t('quantity')}: {line.qty}
                          </span>
                          {isExpressMode && (() => {
                            const maxExpressQty =
                              typeof product.stockQty === 'number'
                                ? Math.max(1, Math.min(20, product.stockQty))
                                : 20;
                            return (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setExpressQty((q) => Math.max(1, q - 1))}
                                  className="flex h-9 w-9 items-center justify-center border border-[#D4D0C8] bg-[#F8F4EC] hover:border-[#C2A477] cursor-pointer"
                                  aria-label={t('decreaseQuantity')}
                                >
                                  -
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setExpressQty((q) => Math.min(maxExpressQty, q + 1))}
                                  disabled={expressQty >= maxExpressQty}
                                  className="flex h-9 w-9 items-center justify-center border border-[#D4D0C8] bg-[#F8F4EC] hover:border-[#C2A477] disabled:opacity-45 cursor-pointer"
                                  aria-label={t('increaseQuantity')}
                                >
                                  +
                                </button>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Privilege / Discount Code Input */}
              <div className="border-t border-[#E8DCC8] py-4">
                <p className="eyebrow text-[0.58rem] text-[#594630]">Privilege Code</p>
                {appliedDiscount ? (
                  <div className="mt-2 flex items-center justify-between border border-[#C2A477] bg-[#F8F4EC] px-3 py-2 text-xs">
                    <div>
                      <span className="font-medium text-[#14120F]">{appliedDiscount.code}</span>
                      <span className="ms-2 text-[#594630]">{appliedDiscount.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedDiscount(null);
                        setPromoInput('');
                        setPromoError(null);
                      }}
                      className="text-[0.68rem] text-[#594630] underline underline-offset-4 hover:text-[#14120F] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Enter privilege code"
                      className="min-w-0 flex-1 border border-[#E8DCC8] bg-white/80 px-3 py-2 text-xs uppercase tracking-wider text-[#14120F] outline-none focus:border-[#C2A477]"
                    />
                    <button
                      type="button"
                      disabled={promoChecking}
                      onClick={() => void handleApplyPromo()}
                      className="border border-[#14120F] bg-[#14120F] px-4 py-2 text-[0.62rem] font-medium uppercase tracking-[0.16em] text-[#F8F4EC] hover:bg-[#C2A477] hover:border-[#C2A477] hover:text-[#14120F] cursor-pointer"
                    >
                      {promoChecking ? '...' : 'Apply'}
                    </button>
                  </div>
                )}
                {promoError && (
                  <p className="mt-1.5 text-[0.7rem] text-[#8A2331]">{promoError}</p>
                )}
              </div>

              <div className="space-y-3 border-t border-[#E8DCC8] pt-5 text-xs text-[#594630]">
                <div className="flex justify-between">
                  <span>{t('subtotal')}</span>
                  <span className="tabular-nums text-[#14120F]">{formatPrice(subtotalUsd)}</span>
                </div>
                {discountUsd > 0 && (
                  <div className="flex justify-between text-[#14120F]">
                    <span>Privilege Discount ({appliedDiscount?.code})</span>
                    <span className="tabular-nums">− {formatPrice(discountUsd)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>{t('complimentaryExpressShipping')}</span>
                  <span className="font-medium text-[#14120F]">Complimentary</span>
                </div>
                <div className="flex justify-between">
                  <span>{t('complimentaryPackaging')}</span>
                  <span className="font-medium text-[#14120F]">Included</span>
                </div>
                <div className="flex justify-between">
                  <span>{t('regionLabel')}</span>
                  <span className="text-[#14120F]">{pick(activeRegion.name)}</span>
                </div>
              </div>

              <div className="mt-5 flex items-baseline justify-between border-t border-[#14120F]/15 pt-5">
                <span className="eyebrow text-[#14120F]">{t('orderTotalLabel')}</span>
                <div className="text-end">
                  <p className="tabular-nums font-display text-3xl text-[#14120F]">
                    {formatPrice(finalTotalUsd)}
                  </p>
                  {currencyCode !== 'USD' && (
                    <p className="mt-0.5 tabular-nums text-[0.7rem] text-[#594630]">
                      {formatUSD(finalTotalUsd)} USD base · {currencyCode}
                    </p>
                  )}
                </div>
              </div>

              <ul className="mt-6 space-y-2.5 border-t border-[#E8DCC8] pt-5 text-[0.72rem] text-[#594630]">
                <li className="flex items-center gap-2.5">
                  <Truck className="h-3.5 w-3.5 shrink-0 text-[#594630]" />
                  <span>{pick(activeRegion.dispatchNote)}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#594630]" />
                  <span>Every shade matched from the unified 32-colour atelier textile palette.</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#594630]" />
                  <span>Authenticity guaranteed with dedicated private client concierge support.</span>
                </li>
              </ul>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Package, Search, Truck } from 'lucide-react';
import { buildWhatsAppUrl, type Product } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { luxButtonClass, PageHero } from '../components/Motion';
import { ProductCard } from '../components/ProductCard';

const INPUT_CLASS =
  'mt-1 w-full border-b border-[#E8DCC8] bg-transparent py-3 text-sm text-[#14120F] outline-none transition-colors focus:border-[#C2A477]';

export function AuthPage() {
  const { t } = useLang();
  const { authReady, firebaseUser, profile, signInWithGoogle } = useStore();
  const navigate = useNavigate();
  const [signingIn, setSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (authReady && firebaseUser && profile) {
    return (
      <section className="mx-auto max-w-md px-6 py-24 text-center">
        <p className="eyebrow text-[#594630]">MAISON SHAMIMA</p>
        <h1 className="mt-4 font-display text-4xl text-[#14120F]">{t('account')}</h1>
        <p className="mt-4 text-sm text-[#594630]">{profile.email}</p>
        <Link to="/account" className={luxButtonClass('dark', 'mt-8')}>
          {t('account')}
        </Link>
      </section>
    );
  }

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setSigningIn(true);
    try {
      await signInWithGoogle();
      navigate('/account');
    } catch (error) {
      const msg =
        error instanceof Error && error.message.includes('popup-closed-by-user')
          ? 'Sign-in window closed before completing verification.'
          : error instanceof Error
            ? error.message
            : 'Unable to sign in with Google at this time.';
      setErrorMessage(msg);
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <section className="mx-auto max-w-md px-6 py-20 md:py-24">
      <p className="eyebrow text-[#594630]">MAISON SHAMIMA</p>
      <h1 className="mt-4 font-display text-4xl text-[#14120F]">{t('signIn')}</h1>
      <p className="mt-4 text-sm leading-relaxed text-[#594630]">
        Sign in with your verified Google account to sync your saved creations, bag, shipping details, and couture enquiries across sessions.
      </p>

      <div className="mt-10 border border-[#E8DCC8] bg-[#F8F4EC] p-7">
        <button
          type="button"
          disabled={signingIn}
          onClick={() => void handleGoogleSignIn()}
          className={luxButtonClass('dark', 'w-full justify-center gap-3')}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0"
          >
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.92h5.27c-.23 1.47-1.69 4.31-5.27 4.31-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.81 4.08 14.7 3 12.18 3 7.21 3 3.18 7.03 3.18 12s4.03 9 9 9c5.19 0 8.64-3.65 8.64-8.8 0-.59-.07-1.04-.15-1.1z"
            />
          </svg>
          <span>{signingIn ? t('loading') : 'Continue with Google'}</span>
        </button>

        {errorMessage && (
          <p role="alert" className="mt-4 text-xs leading-relaxed text-[#8A2331]">
            {errorMessage}
          </p>
        )}
      </div>

      <div className="mt-8 flex justify-center gap-6 text-xs text-[#594630]">
        <Link to="/privacy" className="hover:text-[#14120F]">
          {t('privacy')}
        </Link>
        <Link to="/terms" className="hover:text-[#14120F]">
          {t('terms')}
        </Link>
      </div>
    </section>
  );
}

export function AccountPage() {
  const { t, setLang } = useLang();
  const {
    authReady,
    firebaseUser,
    profile,
    updateProfile,
    signOut,
    enquiries,
    recentlyViewed,
    showToast,
    getProductBySlugLive,
  } = useStore();
  const navigate = useNavigate();

  const recentProducts = recentlyViewed
    .map((s) => getProductBySlugLive(s))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  if (!authReady) {
    return (
      <section className="mx-auto max-w-lg px-6 py-24 text-center">
        <p className="eyebrow text-[#594630]">{t('loading')}</p>
      </section>
    );
  }

  if (!firebaseUser || !profile) {
    return (
      <section className="mx-auto max-w-lg px-6 py-24 text-center">
        <p className="eyebrow text-[#594630]">MAISON SHAMIMA</p>
        <h1 className="mt-4 font-display text-4xl text-[#14120F]">{t('account')}</h1>
        <p className="mt-4 text-sm text-[#594630]">
          Sign in with Google to manage your shipping preferences, saved creations, and couture enquiries.
        </p>
        <Link to="/auth" className={luxButtonClass('dark', 'mt-8')}>
          {t('signIn')}
        </Link>
      </section>
    );
  }

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const nextLang = formData.get('language') === 'ar' ? 'ar' : 'en';
    updateProfile({
      full_name: String(formData.get('full_name') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      country: String(formData.get('country') ?? ''),
      address: String(formData.get('address') ?? ''),
      language: nextLang,
    });
    setLang(nextLang);
    showToast(t('detailsSaved'));
  };

  return (
    <section className="mx-auto max-w-5xl px-6 py-16 md:py-20">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-6">
        <div>
          <p className="eyebrow text-[#594630]">MAISON SHAMIMA</p>
          <h1 className="mt-2 font-display text-4xl text-[#14120F]">{t('account')}</h1>
          <p className="mt-1 text-xs text-[#594630]">{profile.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            void signOut().then(() => navigate('/auth'));
          }}
          className="text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F] cursor-pointer"
        >
          {t('signOut')}
        </button>
      </div>

      <div className="mt-8 flex flex-wrap gap-6 text-xs tracking-wider uppercase text-[#594630]">
        <Link to="/wishlist" className="underline underline-offset-4 hover:text-[#14120F]">
          {t('wishlist')}
        </Link>
        <Link to="/compare" className="underline underline-offset-4 hover:text-[#14120F]">
          {t('compareCreations')}
        </Link>
        <Link to="/track-order" className="underline underline-offset-4 hover:text-[#14120F]">
          {t('trackOrder')}
        </Link>
      </div>

      <div className="mt-12 grid gap-14 md:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl text-[#14120F]">{t('personalDetails')}</h2>
          <form onSubmit={handleSave} className="mt-6 space-y-5">
            <label className="block text-sm text-[#14120F]">
              {t('formName')}
              <input
                name="full_name"
                defaultValue={profile.full_name}
                maxLength={150}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block text-sm text-[#14120F]">
              {t('formPhone')}
              <input
                name="phone"
                defaultValue={profile.phone}
                maxLength={150}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block text-sm text-[#14120F]">
              {t('formCountry')}
              <input
                name="country"
                defaultValue={profile.country}
                maxLength={150}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block text-sm text-[#14120F]">
              {t('address')}
              <input
                name="address"
                defaultValue={profile.address}
                maxLength={1000}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block text-sm text-[#14120F]">
              {t('preferredLanguage')}
              <select
                name="language"
                defaultValue={profile.language}
                className={INPUT_CLASS}
              >
                <option value="en">{t('english')}</option>
                <option value="ar">{t('arabic')}</option>
              </select>
            </label>
            <div className="pt-2">
              <button type="submit" className={luxButtonClass('dark')}>
                {t('saveDetails')}
              </button>
            </div>
          </form>
        </div>

        <div>
          <h2 className="font-display text-2xl text-[#14120F]">{t('enquiryHistory')}</h2>
          {enquiries.length > 0 ? (
            <ul className="mt-6 divide-y divide-[#E8DCC8] border-y border-[#E8DCC8]">
              {enquiries.map((item) => (
                <li key={item.id} className="py-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-display text-lg text-[#14120F]" dir="ltr">
                      {item.reference}
                    </p>
                    {item.details.subtotal && (
                      <span className="tabular-nums text-xs font-medium text-[#14120F]">
                        {item.details.subtotal}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#594630]">
                    {new Date(item.created_at).toLocaleDateString()} · {t(item.status)}
                    {item.details.destination ? ` · ${item.details.destination}` : ''}
                  </p>
                  {item.details.items && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#29211C]" dir="ltr">
                      {item.details.items}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-[#594630]">{t('noEnquiries')}</p>
          )}
          <p className="mt-8 text-sm leading-relaxed text-[#594630]">
            {t('orderTrackingNote')}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/track-order" className={luxButtonClass('dark')}>
              {t('trackOrder')}
            </Link>
            <Link to="/bespoke" className={luxButtonClass('outline')}>
              {t('bespokeCta')}
            </Link>
          </div>
        </div>
      </div>

      {recentProducts.length > 0 && (
        <div className="mt-16 border-t border-[#E8DCC8] pt-12">
          <h2 className="font-display text-2xl text-[#14120F]">{t('recentlyViewed')}</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {recentProducts.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function ResetPasswordPage() {
  const { t } = useLang();

  return (
    <section className="mx-auto max-w-md px-6 py-24 text-center">
      <p className="eyebrow text-[#594630]">MAISON SHAMIMA</p>
      <h1 className="mt-4 font-display text-4xl text-[#14120F]">{t('signIn')}</h1>
      <p className="mt-4 text-sm leading-relaxed text-[#594630]">
        Maison Shamima client accounts are secured through Google authentication. Manage your credentials directly through your Google account.
      </p>
      <Link to="/auth" className={luxButtonClass('dark', 'mt-8')}>
        {t('signIn')}
      </Link>
    </section>
  );
}

interface TrackedOrderResult {
  reference: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  currencyCode: string;
  subtotalUsd: number;
  discountAmountUsd: number;
  totalUsd: number;
  formattedTotal: string;
  destination: {
    city: string;
    country: string;
  };
  tracking: {
    courierName: string;
    trackingNumber: string;
    deliveryStatus: string;
    estimatedDispatch: string;
    shippedAt: string;
    deliveredAt: string;
  };
  items: Array<{
    slug: string;
    name: string;
    size: string;
    qty: number;
    colour: string;
    colourCode: string;
    unitPriceUsd: number;
    lineTotalUsd: number;
  }>;
}

const TRACK_TIMELINE_STEPS = [
  { key: 'confirmed', en: 'Order Confirmed', ar: 'تم تأكيد الطلب' },
  { key: 'processing', en: 'Atelier Preparation', ar: 'التحضير في المشغل' },
  { key: 'packed', en: 'Steamed & Packaged', ar: 'الكيّ والتغليف' },
  { key: 'shipped', en: 'Dispatched', ar: 'تم الشحن' },
  { key: 'delivered', en: 'Delivered', ar: 'تم التسليم' },
] as const;

export function OrderTrackingPage() {
  const { t, lang } = useLang();
  const { profile, whatsappConfig, siteContent } = useStore();
  const [searchParams] = useSearchParams();
  const initialRef = (searchParams.get('ref') || '').trim().toUpperCase();

  const [reference, setReference] = useState(initialRef);
  const [email, setEmail] = useState(profile?.email || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackedOrderResult | null>(null);

  useEffect(() => {
    if (profile?.email && !email) {
      setEmail(profile.email);
    }
  }, [profile?.email, email]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRef = reference.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanRef || !cleanEmail || loading) return;

    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: cleanRef, email: cleanEmail }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        order?: TrackedOrderResult;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.order) {
        setResult(null);
        setError(data.error || 'Unable to locate an order matching those details.');
        return;
      }
      setResult(data.order);
    } catch {
      setResult(null);
      setError('Unable to reach our dispatch service right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const activeStepIndex = (() => {
    const raw = (result?.tracking.deliveryStatus || result?.status || 'confirmed').toLowerCase();
    const idx = TRACK_TIMELINE_STEPS.findIndex((s) => s.key === raw);
    if (raw === 'cancelled') return -1;
    return idx >= 0 ? idx : 0;
  })();

  return (
    <>
      <PageHero
        label={t('trackOrderEyebrow')}
        title={t('trackOrder')}
        intro={t('trackOrderIntro')}
      />

      <section className="mx-auto max-w-4xl px-6 pb-20 md:px-8">
        <form
          onSubmit={(e) => void handleLookup(e)}
          className="border border-[#E8DCC8] bg-[#F8F4EC] p-7 md:p-10"
        >
          <div className="grid gap-6 md:grid-cols-2">
            <label className="block text-sm text-[#14120F]">
              <span className="eyebrow text-[0.65rem] text-[#594630]">
                {t('orderReferenceLabel')} *
              </span>
              <input
                type="text"
                required
                dir="ltr"
                value={reference}
                onChange={(e) => setReference(e.target.value.toUpperCase())}
                placeholder="SHM-ORD-XXXX-XXXX"
                className={`${INPUT_CLASS} uppercase`}
              />
            </label>

            <label className="block text-sm text-[#14120F]">
              <span className="eyebrow text-[0.65rem] text-[#594630]">
                {t('formEmail')} *
              </span>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
                className={INPUT_CLASS}
              />
            </label>
          </div>

          {error && (
            <p role="alert" className="mt-5 text-xs text-[#8A2331]">
              {error}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <button
              type="submit"
              disabled={loading}
              className={luxButtonClass('dark', 'gap-2.5 disabled:opacity-60')}
            >
              <Search className="h-4 w-4" />
              <span>{loading ? t('checkingOrderStatus') : t('checkOrderStatus')}</span>
            </button>

            <a
              href={buildWhatsAppUrl(
                reference.trim()
                  ? `Hello Maison Shamima Concierge, I would like an update on order ${reference.trim()}.`
                  : undefined,
                siteContent.contactDetails.whatsappNumber || whatsappConfig.contactNumber
              )}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F]"
            >
              {t('askConcierge')}
            </a>
          </div>
        </form>

        {result && (
          <div className="mt-10 border border-[#C2A477]/45 bg-[#F8F4EC] p-7 md:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E8DCC8] pb-6">
              <div>
                <p className="eyebrow text-[#594630]">{t('orderReferenceLabel')}</p>
                <h2 className="mt-1.5 font-display text-3xl text-[#14120F]" dir="ltr">
                  {result.reference}
                </h2>
                <p className="mt-1 text-xs text-[#594630]">
                  {new Date(result.createdAt).toLocaleDateString()} · {result.destination.city}
                  {result.destination.country ? `, ${result.destination.country}` : ''}
                </p>
              </div>
              <div className="text-start md:text-end">
                <p className="eyebrow text-[#594630]">{t('orderTotalLabel')}</p>
                <p className="mt-1 font-display text-2xl text-[#14120F]" dir="ltr">
                  {result.formattedTotal} {result.currencyCode}
                </p>
                <p className="mt-1 text-xs capitalize text-[#594630]">
                  {result.paymentMethod} · {result.paymentStatus.replace(/_/g, ' ')}
                </p>
              </div>
            </div>

            <div className="mt-8">
              <p className="eyebrow mb-5 text-[#594630]">Atelier Dispatch Progress</p>
              {result.status === 'cancelled' || result.tracking.deliveryStatus === 'cancelled' ? (
                <div className="border border-[#8A2331]/30 bg-[#8A2331]/5 px-5 py-4 text-sm text-[#8A2331]">
                  This order has been cancelled. Please contact Private Client Concierge if you require assistance.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-5">
                  {TRACK_TIMELINE_STEPS.map((step, idx) => {
                    const completed = idx <= activeStepIndex;
                    return (
                      <div
                        key={step.key}
                        className={`border p-3.5 transition-colors ${
                          completed
                            ? 'border-[#C2A477] bg-[#E8DCC8]/40 text-[#14120F]'
                            : 'border-[#E8DCC8] bg-transparent text-[#594630]/75'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center border ${
                              completed
                                ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                                : 'border-[#E8DCC8] text-[#594630]'
                            }`}
                          >
                            {completed ? <Check className="h-3.5 w-3.5" /> : <Package className="h-3 w-3" />}
                          </span>
                          <span className="text-xs font-medium">
                            {lang === 'ar' ? step.ar : step.en}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {(result.tracking.courierName ||
              result.tracking.trackingNumber ||
              result.tracking.estimatedDispatch) && (
              <div className="mt-8 grid gap-4 border border-[#E8DCC8] bg-[#E8DCC8]/20 p-5 sm:grid-cols-3">
                <div>
                  <p className="eyebrow text-[0.65rem] text-[#594630]">Courier</p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-[#14120F]">
                    <Truck className="h-4 w-4 text-[#594630]" />
                    <span>{result.tracking.courierName || 'International Express'}</span>
                  </p>
                </div>
                <div>
                  <p className="eyebrow text-[0.65rem] text-[#594630]">Tracking Number</p>
                  <p className="mt-1 text-sm font-medium text-[#14120F]" dir="ltr">
                    {result.tracking.trackingNumber || 'Assigned upon dispatch'}
                  </p>
                </div>
                <div>
                  <p className="eyebrow text-[0.65rem] text-[#594630]">Estimated Dispatch</p>
                  <p className="mt-1 text-sm text-[#14120F]">
                    {result.tracking.estimatedDispatch || '3–7 business days'}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-8 border-t border-[#E8DCC8] pt-6">
              <p className="eyebrow mb-4 text-[#594630]">Selected Abaya Creations</p>
              <ul className="divide-y divide-[#E8DCC8]">
                {result.items.map((item, idx) => (
                  <li key={`${item.slug}-${item.size}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div>
                      <Link
                        to={`/product/${item.slug}`}
                        className="font-display text-lg text-[#14120F] hover:text-[#594630]"
                        dir="ltr"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-[#594630]">
                        <span>Size {item.size}</span>
                        <span>·</span>
                        <span>Qty {item.qty}</span>
                        <span>·</span>
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full border border-[#14120F]/20"
                          style={{ backgroundColor: item.colourCode }}
                        />
                        <span>{item.colour}</span>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

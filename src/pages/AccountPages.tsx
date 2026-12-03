import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BarChart3, Check, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { WHATSAPP_PAGE_LABELS, type WhatsAppPageKey } from '../config/whatsappConfig';
import { getProductBySlug, PRODUCTS, type Product } from '../data/catalog';
import {
  CANONICAL_RECOLOUR_SHADES,
  type GeneratedPreviewRecord,
  type RecolourModelId,
} from '../data/recolourLibrary';
import { useLang } from '../context/LanguageContext';
import { useStore, type EnquiryRecord } from '../context/StoreContext';
import { luxButtonClass, PageHero } from '../components/Motion';
import { ProductCard } from '../components/ProductCard';
import { AdminVideoManager } from '../components/AdminVideoManager';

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
  } = useStore();
  const navigate = useNavigate();

  const recentProducts = recentlyViewed
    .map((s) => getProductBySlug(s))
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
        <Link to="/admin" className="underline underline-offset-4 hover:text-[#14120F]">
          {t('admin')}
        </Link>
        <Link to="/contact" className="underline underline-offset-4 hover:text-[#14120F]">
          {t('orders')}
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
          <Link to="/bespoke" className={luxButtonClass('outline', 'mt-6')}>
            {t('bespokeCta')}
          </Link>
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

export function AdminPage() {
  const { t } = useLang();
  const {
    enquiries,
    updateEnquiryStatus,
    whatsappConfig,
    updateWhatsAppConfig,
    resetWhatsAppConfig,
    recolourConfig,
    refreshRecolourConfig,
    refreshVideoConfig,
    showToast,
  } = useStore();

  const [statusFilter, setStatusFilter] = useState<string>('');
  const statuses: EnquiryRecord['status'][] = [
    'received',
    'in_review',
    'responded',
    'closed',
  ];
  const pageKeys = Object.keys(WHATSAPP_PAGE_LABELS) as WhatsAppPageKey[];

  // Server-protected AI Studio controls (Bearer token kept strictly in React memory)
  const [adminToken, setAdminToken] = useState<string>('');
  const [authMode, setAuthMode] = useState<'needs-claim' | 'claimed' | 'configured-env'>('claimed');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [previews, setPreviews] = useState<GeneratedPreviewRecord[]>([]);
  const [serverOrders, setServerOrders] = useState<
    Array<{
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
        address: string;
      };
      paymentMethod: string;
      formattedTotal: string;
      subtotalUsd: number;
      items: Array<{
        name: string;
        size: string;
        qty: number;
        colour: string;
        colourCode: string;
      }>;
    }>
  >([]);
  const [analyticsSummary, setAnalyticsSummary] = useState<{
    totalEvents: number;
    counts: Record<string, number>;
    topProducts: { slug: string; views: number; adds: number; wishlists: number }[];
    topFilms: { filmId: string; title: string; views: number; completes: number }[];
  } | null>(null);
  const [selectedProductRuleSlug, setSelectedProductRuleSlug] = useState(
    PRODUCTS[0]?.slug ?? ''
  );

  // Local editable AI studio controls synced on save
  const [aiEnabled, setAiEnabled] = useState(recolourConfig.enabled);
  const [allowCustom, setAllowCustom] = useState(recolourConfig.allowCustomColours);
  const [aiModel, setAiModel] = useState<RecolourModelId>(recolourConfig.model);
  const [hourlyLimit, setHourlyLimit] = useState(recolourConfig.hourlyRateLimit);
  const [dailyLimit, setDailyLimit] = useState(recolourConfig.dailyLimit);
  const [enabledColours, setEnabledColours] = useState<string[]>(
    recolourConfig.enabledColourNames
  );
  const [productAllowed, setProductAllowed] = useState<Record<string, string[]>>(
    recolourConfig.productAllowedColours
  );

  useEffect(() => {
    setAiEnabled(recolourConfig.enabled);
    setAllowCustom(recolourConfig.allowCustomColours);
    setAiModel(recolourConfig.model);
    setHourlyLimit(recolourConfig.hourlyRateLimit);
    setDailyLimit(recolourConfig.dailyLimit);
    setEnabledColours(recolourConfig.enabledColourNames);
    setProductAllowed(recolourConfig.productAllowedColours);
  }, [recolourConfig]);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/recolour/admin/status');
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          authMode?: 'needs-claim' | 'claimed' | 'configured-env';
        };
        if (data.ok && data.authMode) {
          setAuthMode(data.authMode);
        }
      } catch {
        // Ignore when offline
      }
    })();
  }, []);

  const loadPreviews = async (token: string) => {
    try {
      const res = await fetch('/api/recolour/admin/previews', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        previews?: GeneratedPreviewRecord[];
      };
      if (data.ok && data.previews) {
        setPreviews(data.previews);
      }
    } catch {
      // Ignore
    }
  };

  const loadAnalyticsSummary = async (token: string) => {
    try {
      const res = await fetch('/api/analytics/admin/summary', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        summary?: {
          totalEvents: number;
          counts: Record<string, number>;
          topProducts: { slug: string; views: number; adds: number; wishlists: number }[];
          topFilms: { filmId: string; title: string; views: number; completes: number }[];
        };
      };
      if (data.ok && data.summary) {
        setAnalyticsSummary(data.summary);
      }
    } catch {
      // Ignore
    }
  };

  const loadOrders = async (token: string) => {
    try {
      const res = await fetch('/api/orders/admin', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        orders?: typeof serverOrders;
      };
      if (data.ok && data.orders) {
        setServerOrders(data.orders);
      }
    } catch {
      // Ignore
    }
  };

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint =
      authMode === 'needs-claim'
        ? '/api/recolour/admin/claim'
        : '/api/recolour/admin/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setAdminToken(data.token);
      setPasscodeInput('');
      setAuthMode('claimed');
      await Promise.all([
        loadPreviews(data.token),
        loadAnalyticsSummary(data.token),
        loadOrders(data.token),
      ]);
      showToast('Atelier Admin Studio unlocked');
    } catch {
      setAuthError('Could not connect to Atelier Admin API.');
    }
  };

  const handleSaveAiSettings = async () => {
    if (!adminToken) return;
    try {
      const res = await fetch('/api/recolour/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          enabled: aiEnabled,
          allowCustomColours: allowCustom,
          model: aiModel,
          hourlyRateLimit: hourlyLimit,
          dailyLimit,
          enabledColourNames: enabledColours,
          productAllowedColours: productAllowed,
        }),
      });
      if (!res.ok) {
        showToast('Could not save Atelier AI settings');
        return;
      }
      await refreshRecolourConfig();
      showToast('AI Recolouring Studio settings saved');
    } catch {
      showToast('Error reaching Atelier server');
    }
  };

  const handlePreviewDecision = async (
    id: string,
    approvalStatus: 'approved' | 'rejected'
  ) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/recolour/admin/previews/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ approvalStatus }),
      });
      if (!res.ok) return;
      await loadPreviews(adminToken);
      showToast(
        approvalStatus === 'approved'
          ? 'Custom colour approved'
          : 'Custom colour rejected'
      );
    } catch {
      // Ignore
    }
  };

  const visible = enquiries.filter(
    (item) => !statusFilter || item.status === statusFilter
  );

  const selectedProductObj = getProductBySlug(selectedProductRuleSlug);
  const currentProductCustomList = productAllowed[selectedProductRuleSlug] ?? [];

  return (
    <>
      <PageHero label="MAISON SHAMIMA" title={t('admin')} />

      {/* Session Enquiries Log */}
      <section className="mx-auto max-w-5xl px-6 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-5">
          <p className="text-xs text-[#594630]">
            Showing {visible.length} session enquiries &amp; orders
          </p>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={t('sortBy')}
            className="border-b border-[#E8DCC8] bg-transparent py-1 text-xs text-[#14120F] outline-none"
          >
            <option value="">{t('all')}</option>
            {statuses.map((st) => (
              <option key={st} value={st}>
                {t(st)}
              </option>
            ))}
          </select>
        </div>

        {visible.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#594630]">{t('noEnquiries')}</p>
        ) : (
          <div className="divide-y divide-[#E8DCC8] border-b border-[#E8DCC8]">
            {visible.map((item) => (
              <details key={item.id} className="py-6">
                <summary className="flex cursor-pointer flex-wrap justify-between gap-3">
                  <span className="font-display text-xl text-[#14120F]" dir="ltr">
                    {item.reference} · {item.details.name || item.kind}
                  </span>
                  <span className="text-xs text-[#594630]">
                    {t(item.status)} · {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </summary>
                <div className="mt-5 grid gap-6 md:grid-cols-2">
                  <dl className="space-y-2 text-sm" dir="ltr">
                    {Object.entries(item.details).map(([k, v]) => (
                      <div key={k}>
                        <dt className="eyebrow text-[0.6rem] text-[#594630]">{k}</dt>
                        <dd className="text-[#14120F]">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div>
                    <select
                      aria-label={t('enquiryHistory')}
                      value={item.status}
                      onChange={(e) =>
                        updateEnquiryStatus(
                          item.id,
                          e.target.value as EnquiryRecord['status']
                        )
                      }
                      className="w-full border border-[#E8DCC8] bg-[#F8F4EC] px-3 py-2 text-xs text-[#14120F]"
                    >
                      {statuses.map((st) => (
                        <option key={st} value={st}>
                          {t(st)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </details>
            ))}
          </div>
        )}
      </section>

      {/* AI Garment Recolouring & Colour Library Controls */}
      <section className="mx-auto max-w-5xl px-6 pb-16">
        <div className="border border-[#C2A477]/60 bg-[#F8F4EC] p-8 md:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-5">
            <div>
              <p className="eyebrow text-[#594630]">AI Textile Studio</p>
              <h2 className="mt-2 font-display text-3xl text-[#14120F]">
                AI Garment Recolouring Controls
              </h2>
              <p className="mt-1 text-xs text-[#594630]">
                {recolourConfig.aiConfigured
                  ? `Connected · Est. ~$${recolourConfig.estimatedCostPerImageUsd.toFixed(3)} USD/new preview · Today: ${recolourConfig.dailyUsageCount}/${recolourConfig.dailyLimit}`
                  : 'Awaiting billing-enabled GEMINI_API_KEY in server Settings > Secrets · Safe fallback to original imagery'}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[0.6rem] uppercase tracking-wider ${
                recolourConfig.aiConfigured
                  ? 'border-[#184A38] bg-[#184A38]/10 text-[#184A38]'
                  : 'border-[#806747] bg-[#E8DCC8]/50 text-[#594630]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {recolourConfig.aiConfigured ? 'AI Service Ready' : 'API Key Required'}
            </span>
          </div>

          {!adminToken ? (
            <form onSubmit={handleAdminAuthSubmit} className="mt-8 max-w-md space-y-4">
              <p className="text-xs leading-relaxed text-[#594630]">
                {authMode === 'needs-claim'
                  ? 'First-run Atelier setup: choose a passcode (6+ characters) to protect AI generation limits, colour rules, and preview approvals.'
                  : 'Enter your Atelier Admin passcode to configure AI generation policies and review custom colour previews.'}
              </p>
              <label className="block text-xs text-[#14120F]">
                <span className="eyebrow block text-[0.6rem] text-[#594630]">
                  {authMode === 'needs-claim'
                    ? 'Claim Atelier Passcode'
                    : 'Atelier Admin Passcode'}
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              {authError && <p className="text-xs text-[#8A2331]">{authError}</p>}
              <button type="submit" className={luxButtonClass('dark')}>
                {authMode === 'needs-claim'
                  ? 'Set Passcode & Unlock Studio'
                  : 'Unlock Studio Controls'}
              </button>
            </form>
          ) : (
            <div className="mt-8 space-y-8">
              {/* Master Controls & Rate Limits */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <label className="flex items-center justify-between border border-[#D4D0C8] bg-white/70 px-4 py-3 text-sm text-[#14120F] cursor-pointer">
                    <span>Enable AI Garment Recolouring</span>
                    <input
                      type="checkbox"
                      checked={aiEnabled}
                      onChange={(e) => setAiEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#14120F]"
                    />
                  </label>
                  <label className="flex items-center justify-between border border-[#D4D0C8] bg-white/70 px-4 py-3 text-sm text-[#14120F] cursor-pointer">
                    <span>Allow Custom Colour Requests</span>
                    <input
                      type="checkbox"
                      checked={allowCustom}
                      onChange={(e) => setAllowCustom(e.target.checked)}
                      className="h-4 w-4 accent-[#14120F]"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block text-xs text-[#14120F] sm:col-span-3">
                    <span className="eyebrow block text-[0.6rem] text-[#594630]">
                      AI Image Editing Model
                    </span>
                    <select
                      value={aiModel}
                      onChange={(e) => setAiModel(e.target.value as RecolourModelId)}
                      className={INPUT_CLASS}
                    >
                      <option value="gemini-3.1-flash-lite-image">
                        Gemini 3.1 Flash Lite Image (~$0.035/img)
                      </option>
                      <option value="gemini-nano-banana-2.1">
                        Nano Banana 2.1 High Detail (~$0.08/img)
                      </option>
                    </select>
                  </label>

                  <label className="block text-xs text-[#14120F]">
                    <span className="eyebrow block text-[0.58rem] text-[#594630]">
                      Hourly / IP Limit
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={hourlyLimit}
                      onChange={(e) => setHourlyLimit(Number(e.target.value))}
                      className={INPUT_CLASS}
                    />
                  </label>

                  <label className="block text-xs text-[#14120F]">
                    <span className="eyebrow block text-[0.58rem] text-[#594630]">
                      Daily Global Cap
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      value={dailyLimit}
                      onChange={(e) => setDailyLimit(Number(e.target.value))}
                      className={INPUT_CLASS}
                    />
                  </label>

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleSaveAiSettings}
                      className={luxButtonClass('dark', 'w-full py-2.5 text-[0.6rem]')}
                    >
                      Save Settings
                    </button>
                  </div>
                </div>
              </div>

              {/* Available Global Colour Library */}
              <div>
                <p className="eyebrow mb-3 text-[0.6rem] text-[#594630]">
                  Global Available Colour Library ({enabledColours.length}/{CANONICAL_RECOLOUR_SHADES.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {CANONICAL_RECOLOUR_SHADES.map((shade) => {
                    const active = enabledColours.includes(shade.name);
                    return (
                      <button
                        key={shade.name}
                        type="button"
                        onClick={() =>
                          setEnabledColours((prev) =>
                            prev.includes(shade.name)
                              ? prev.filter((c) => c !== shade.name)
                              : [...prev, shade.name]
                          )
                        }
                        className={`inline-flex items-center gap-2 border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                          active
                            ? 'border-[#14120F] bg-[#E8DCC8]/55 text-[#14120F]'
                            : 'border-[#E8DCC8] bg-white/50 text-[#594630] opacity-60'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-[#14120F]/20"
                          style={{ background: shade.hex }}
                        />
                        <span>{shade.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Per-Product Allowed Colours Override */}
              <div className="border-t border-[#E8DCC8] pt-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="eyebrow text-[0.6rem] text-[#594630]">
                    Per-Product Allowed Colours Override
                  </p>
                  <select
                    value={selectedProductRuleSlug}
                    onChange={(e) => setSelectedProductRuleSlug(e.target.value)}
                    className="border-b border-[#D4D0C8] bg-transparent py-1 text-xs text-[#14120F] outline-none"
                  >
                    {PRODUCTS.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedProductObj && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setProductAllowed((prev) => {
                          const next = { ...prev };
                          delete next[selectedProductRuleSlug];
                          return next;
                        })
                      }
                      className={`border px-2.5 py-1 text-[0.62rem] uppercase tracking-wider cursor-pointer ${
                        currentProductCustomList.length === 0
                          ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                          : 'border-[#E8DCC8] bg-white/60 text-[#594630]'
                      }`}
                    >
                      Use Default Library
                    </button>
                    {CANONICAL_RECOLOUR_SHADES.map((shade) => {
                      const active = currentProductCustomList.includes(shade.name);
                      return (
                        <button
                          key={shade.name}
                          type="button"
                          onClick={() =>
                            setProductAllowed((prev) => {
                              const existing = prev[selectedProductRuleSlug] ?? [];
                              const updated = existing.includes(shade.name)
                                ? existing.filter((x) => x !== shade.name)
                                : [...existing, shade.name];
                              return {
                                ...prev,
                                [selectedProductRuleSlug]: updated,
                              };
                            })
                          }
                          className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[0.65rem] cursor-pointer ${
                            active
                              ? 'border-[#14120F] bg-[#E8DCC8]/75 text-[#14120F]'
                              : 'border-[#E8DCC8] bg-white/50 text-[#594630]'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ background: shade.hex }}
                          />
                          <span>{shade.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Generated Previews & Custom Colour Approval Queue */}
              <div className="border-t border-[#E8DCC8] pt-6">
                <div className="flex items-center justify-between">
                  <p className="eyebrow text-[0.6rem] text-[#594630]">
                    Generated Previews &amp; Custom Shade Requests ({previews.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadPreviews(adminToken)}
                    className="text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F] cursor-pointer"
                  >
                    Refresh Queue
                  </button>
                </div>

                {previews.length === 0 ? (
                  <p className="mt-4 text-xs text-[#594630]">
                    No generated AI previews recorded yet.
                  </p>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {previews.map((item) => (
                      <div
                        key={item.id}
                        className="border border-[#E8DCC8] bg-white/75 p-3 text-xs"
                      >
                        <div className="aspect-[3/4] overflow-hidden bg-[#E8DCC8]/30">
                          <img
                            src={item.previewDataUrl}
                            alt={`${item.productName} ${item.colourName}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <p className="mt-2 font-display text-sm text-[#14120F]">
                          {item.productName}
                        </p>
                        <p className="text-[0.68rem] text-[#594630]">
                          {item.reference} · {item.colourName} ({item.colourCode})
                        </p>
                        <p className="mt-0.5 text-[0.62rem] uppercase tracking-wider text-[#594630]">
                          Status: {item.approvalStatus}
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handlePreviewDecision(item.id, 'approved')}
                            className="flex flex-1 items-center justify-center gap-1 border border-[#184A38] py-1.5 text-[0.62rem] uppercase text-[#184A38] hover:bg-[#184A38] hover:text-white cursor-pointer"
                          >
                            <Check className="h-3 w-3" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => void handlePreviewDecision(item.id, 'rejected')}
                            className="flex flex-1 items-center justify-center gap-1 border border-[#8A2331] py-1.5 text-[0.62rem] uppercase text-[#8A2331] hover:bg-[#8A2331] hover:text-white cursor-pointer"
                          >
                            <X className="h-3 w-3" /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Direct Orders, Cinematic Video Content Management & Conversion Analytics (unlocked with Atelier Admin session) */}
      {adminToken && (
        <>
          <section className="mx-auto max-w-5xl px-6 pb-16">
            <div className="border border-[#C2A477]/60 bg-[#F8F4EC] p-8 md:p-10">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-5">
                <div>
                  <p className="eyebrow text-[#594630]">Direct Website Checkout</p>
                  <h2 className="mt-2 font-display text-3xl text-[#14120F]">
                    Persisted Direct Orders ({serverOrders.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => void loadOrders(adminToken)}
                  className="inline-flex items-center gap-2 border border-[#14120F] px-4 py-2 text-[0.6rem] uppercase tracking-[0.18em] text-[#14120F] transition-colors hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Refresh Orders</span>
                </button>
              </div>
              {serverOrders.length === 0 ? (
                <p className="mt-6 text-xs text-[#594630]">
                  No direct website checkout orders recorded yet.
                </p>
              ) : (
                <div className="mt-6 divide-y divide-[#E8DCC8]">
                  {serverOrders.map((ord) => (
                    <div key={ord.id} className="py-5 text-xs">
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <p className="font-display text-xl text-[#14120F]" dir="ltr">
                          {ord.reference} · {ord.customer.fullName}
                        </p>
                        <p className="tabular-nums font-medium text-[#14120F]">
                          {ord.formattedTotal} (${ord.subtotalUsd} USD)
                        </p>
                      </div>
                      <p className="mt-1 text-[#594630]" dir="ltr">
                        {ord.customer.city}, {ord.customer.country} · {ord.customer.phone} · {ord.paymentMethod}
                      </p>
                      <p className="mt-1 text-[#29211C]" dir="ltr">
                        {ord.items
                          .map((i) => `${i.name} (${i.colour}, ${i.size} × ${i.qty})`)
                          .join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <AdminVideoManager
            adminToken={adminToken}
            onConfigSaved={refreshVideoConfig}
            showToast={showToast}
          />

          <section className="mx-auto max-w-5xl px-6 pb-16">
            <div className="border border-[#C2A477]/60 bg-[#F8F4EC] p-8 md:p-10">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-5">
                <div>
                  <p className="eyebrow text-[#594630]">Maison Telemetry &amp; Conversion</p>
                  <h2 className="mt-2 flex items-center gap-2.5 font-display text-3xl text-[#14120F]">
                    <BarChart3 className="h-6 w-6 text-[#C2A477]" strokeWidth={1.5} />
                    <span>Video Engagement &amp; Atelier Conversion Summary</span>
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => void loadAnalyticsSummary(adminToken)}
                  className="inline-flex items-center gap-2 border border-[#14120F] px-4 py-2 text-[0.6rem] uppercase tracking-[0.18em] text-[#14120F] transition-colors hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Refresh Metrics</span>
                </button>
              </div>

              {analyticsSummary ? (
                <div className="mt-7 space-y-8">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    {[
                      { label: 'Product Views', value: analyticsSummary.counts.product_view ?? 0 },
                      { label: 'Add to Bag', value: analyticsSummary.counts.add_to_bag ?? 0 },
                      { label: 'Wishlist Saves', value: analyticsSummary.counts.wishlist_add ?? 0 },
                      {
                        label: 'Enquiries & Orders',
                        value:
                          (analyticsSummary.counts.bespoke_enquiry ?? 0) +
                          (analyticsSummary.counts.order_enquiry ?? 0),
                      },
                      { label: 'WhatsApp Clicks', value: analyticsSummary.counts.whatsapp_click ?? 0 },
                      {
                        label: 'Reel Plays / Full',
                        value: `${analyticsSummary.counts.video_view ?? 0} / ${analyticsSummary.counts.video_complete ?? 0}`,
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="border border-[#E8DCC8] bg-white/75 p-4 text-center"
                      >
                        <p className="eyebrow text-[0.54rem] text-[#594630]">{stat.label}</p>
                        <p className="mt-2 tabular-nums font-display text-2xl text-[#14120F]">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="border border-[#E8DCC8] bg-white/75 p-5">
                      <p className="eyebrow mb-3 text-[0.58rem] text-[#594630]">
                        Top Viewed &amp; Bagged Abayas
                      </p>
                      {analyticsSummary.topProducts.length === 0 ? (
                        <p className="text-xs text-[#806747]">No product activity logged yet.</p>
                      ) : (
                        <ul className="divide-y divide-[#E8DCC8] text-xs">
                          {analyticsSummary.topProducts.map((p) => (
                            <li key={p.slug} className="flex items-center justify-between py-2">
                              <span className="truncate font-medium text-[#14120F]" dir="ltr">
                                {getProductBySlug(p.slug)?.name || p.slug}
                              </span>
                              <span className="shrink-0 tabular-nums text-[#594630]">
                                {p.views} views · {p.adds} bag
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="border border-[#E8DCC8] bg-white/75 p-5">
                      <p className="eyebrow mb-3 text-[0.58rem] text-[#594630]">
                        Top Atelier Reels &amp; Chapter Films
                      </p>
                      {analyticsSummary.topFilms.length === 0 ? (
                        <p className="text-xs text-[#806747]">No film playback events logged yet.</p>
                      ) : (
                        <ul className="divide-y divide-[#E8DCC8] text-xs">
                          {analyticsSummary.topFilms.map((f) => (
                            <li key={f.filmId} className="flex items-center justify-between py-2">
                              <span className="truncate font-medium text-[#14120F]" dir="ltr">
                                {f.title}
                              </span>
                              <span className="shrink-0 tabular-nums text-[#594630]">
                                {f.views} plays · {f.completes} complete
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-6 text-xs text-[#594630]">Loading Atelier conversion summary…</p>
              )}
            </div>
          </section>
        </>
      )}

      {/* WhatsApp Concierge Controls */}
      <section className="mx-auto max-w-5xl px-6 pb-24">
        <div className="border border-[#C2A477]/50 bg-[#E8DCC8]/25 p-8 md:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D4D0C8] pb-5">
            <div>
              <p className="eyebrow text-[#594630]">Concierge Configuration</p>
              <h2 className="mt-2 font-display text-3xl text-[#14120F]">
                WhatsApp Floating Concierge Controls
              </h2>
              <p className="mt-1 text-xs text-[#594630]">
                Changes take effect immediately across your active browser session.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetWhatsAppConfig();
                showToast('WhatsApp concierge defaults restored');
              }}
              className="eyebrow border border-[#14120F] px-4 py-2 text-[0.6rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
            >
              Restore Defaults
            </button>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {/* Master Toggles */}
            <div className="space-y-4">
              <label className="flex items-center justify-between border border-[#D4D0C8] bg-[#F8F4EC] px-4 py-3 text-sm text-[#14120F] cursor-pointer">
                <span>Enable Floating WhatsApp Button</span>
                <input
                  type="checkbox"
                  checked={whatsappConfig.enabled}
                  onChange={(e) =>
                    updateWhatsAppConfig({ enabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#14120F]"
                />
              </label>

              <label className="flex items-center justify-between border border-[#D4D0C8] bg-[#F8F4EC] px-4 py-3 text-sm text-[#14120F] cursor-pointer">
                <span>Show Floating Label Text</span>
                <input
                  type="checkbox"
                  checked={whatsappConfig.showLabel}
                  onChange={(e) =>
                    updateWhatsAppConfig({ showLabel: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#14120F]"
                />
              </label>

              <label className="flex items-center justify-between border border-[#D4D0C8] bg-[#F8F4EC] px-4 py-3 text-sm text-[#14120F] cursor-pointer">
                <span>Product-Specific Auto-Prefill on Product Pages</span>
                <input
                  type="checkbox"
                  checked={whatsappConfig.productSpecificEnquiry}
                  onChange={(e) =>
                    updateWhatsAppConfig({
                      productSpecificEnquiry: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#14120F]"
                />
              </label>

              <label className="block text-xs text-[#14120F]">
                <span className="eyebrow block text-[0.6rem] text-[#594630]">
                  Floating Label Text
                </span>
                <input
                  type="text"
                  value={whatsappConfig.labelText}
                  onChange={(e) =>
                    updateWhatsAppConfig({ labelText: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs text-[#14120F]">
                  <span className="eyebrow block text-[0.6rem] text-[#594630]">
                    WhatsApp Number (digits only)
                  </span>
                  <input
                    type="text"
                    value={whatsappConfig.contactNumber}
                    onChange={(e) =>
                      updateWhatsAppConfig({ contactNumber: e.target.value })
                    }
                    className={INPUT_CLASS}
                    dir="ltr"
                  />
                </label>

                <label className="block text-xs text-[#14120F]">
                  <span className="eyebrow block text-[0.6rem] text-[#594630]">
                    Screen Position
                  </span>
                  <select
                    value={whatsappConfig.position}
                    onChange={(e) =>
                      updateWhatsAppConfig({
                        position:
                          e.target.value === 'bottom-left'
                            ? 'bottom-left'
                            : 'bottom-right',
                      })
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="bottom-right">Bottom Right (Default)</option>
                    <option value="bottom-left">Bottom Left</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Welcome Message & Per-Page Visibility */}
            <div className="space-y-5">
              <label className="block text-xs text-[#14120F]">
                <span className="eyebrow block text-[0.6rem] text-[#594630]">
                  Default Welcome Message
                </span>
                <textarea
                  rows={3}
                  value={whatsappConfig.welcomeMessage}
                  onChange={(e) =>
                    updateWhatsAppConfig({ welcomeMessage: e.target.value })
                  }
                  className="mt-2 w-full border border-[#D4D0C8] bg-[#F8F4EC] p-3 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                />
              </label>

              <div>
                <p className="eyebrow mb-3 text-[0.6rem] text-[#594630]">
                  Show Floating Button on Selected Pages
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {pageKeys.map((pk) => (
                    <label
                      key={pk}
                      className="flex items-center gap-2.5 border border-[#D4D0C8] bg-[#F8F4EC] px-3 py-2 text-xs text-[#14120F] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={whatsappConfig.enabledPages[pk]}
                        onChange={(e) =>
                          updateWhatsAppConfig({
                            enabledPages: {
                              ...whatsappConfig.enabledPages,
                              [pk]: e.target.checked,
                            },
                          })
                        }
                        className="h-3.5 w-3.5 accent-[#14120F]"
                      />
                      <span>{WHATSAPP_PAGE_LABELS[pk]}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

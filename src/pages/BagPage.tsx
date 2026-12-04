import React from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import {
  buildWhatsAppUrl,
  formatUSD,
  INTERNATIONAL_REGIONS,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { LuxuryImage } from '../components/BrandWordmark';
import { luxButtonClass, PageHero } from '../components/Motion';

export function BagPage() {
  const { t, pick } = useLang();
  const {
    lines,
    setQty,
    removeFromBag,
    regionCode,
    currencyCode,
    formatPrice,
    addEnquiry,
    setExpressBuyLine,
    whatsappConfig,
    previewMemoryCache,
    getProductBySlugLive,
  } = useStore();

  const currentRegion =
    INTERNATIONAL_REGIONS.find((r) => r.code === regionCode) ?? INTERNATIONAL_REGIONS[0];

  const subtotal = lines.reduce((sum, item) => {
    const p = getProductBySlugLive(item.slug);
    return sum + (p?.price ?? 0) * item.qty;
  }, 0);

  const message = [
    'Hello Maison Shamima, I would like to order:',
    ...lines.map((item) => {
      const p = getProductBySlugLive(item.slug);
      if (!p) return '';
      const chosenShade = item.colour || p.colour;
      const chosenCode = item.colourCode || item.customisation?.colourCode || '';
      const customNote = [
        item.customisation?.garmentRegion
          ? `Layer: ${item.customisation.garmentRegion}`
          : '',
        item.customisation?.previewReference
          ? `Preview Ref: ${item.customisation.previewReference}`
          : '',
        item.customisation?.isCustomColourRequest
          ? 'Custom Colour Request (Requires Confirmation)'
          : '',
        item.customisation?.embellishment,
        item.customisation?.sleeve,
        item.customisation?.length,
        item.customisation?.notes,
      ]
        .filter(Boolean)
        .join(' / ');
      return `• ${p.name} — Shade: ${chosenShade}${
        chosenCode ? ` (${chosenCode})` : ''
      }, Size ${item.size}${
        customNote ? ` [${customNote}]` : ''
      } × ${item.qty} (${formatPrice(p.price * item.qty)})`;
    }),
    `Shipping destination: ${currentRegion.name.en}`,
    currencyCode !== 'USD'
      ? `Estimated subtotal (${currencyCode}): ${formatPrice(subtotal)} (${formatUSD(subtotal)} USD base)`
      : `Subtotal: ${formatUSD(subtotal)} (USD)`,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsAppUrl = buildWhatsAppUrl(message, whatsappConfig.contactNumber);

  return (
    <>
      <PageHero label="MAISON SHAMIMA" title={t('bagTitle')} />

      <section className="mx-auto max-w-5xl px-6 pb-28 md:px-8">
        {lines.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-[#594630]">{t('bagEmpty')}</p>
            <Link to="/shop" className={luxButtonClass('outline', 'mt-8')}>
              {t('ctaDiscover')}
            </Link>
          </div>
        ) : (
          <div className="grid gap-14 lg:grid-cols-3">
            <ul className="divide-y divide-[#E8DCC8] border-y border-[#E8DCC8] lg:col-span-2">
              {lines.map((line) => {
                const product = getProductBySlugLive(line.slug);
                if (!product) return null;
                const displayColour = line.colour || product.colour;
                const displayCode =
                  line.colourCode || line.customisation?.colourCode || '';
                const matchedPreview = line.customisation?.previewReference
                  ? Object.values(previewMemoryCache).find(
                      (p) => p.reference === line.customisation?.previewReference
                    )
                  : undefined;
                const thumbSrc = matchedPreview?.previewDataUrl || product.images[0];

                return (
                  <li
                    key={`${line.slug}-${line.size}-${line.colour ?? ''}`}
                    className="grid grid-cols-[6rem_minmax(0,1fr)] gap-5 py-6"
                  >
                    <Link to={`/product/${product.slug}`}>
                      <LuxuryImage
                        src={thumbSrc}
                        alt={product.name}
                        className="aspect-[3/4] w-24 object-cover"
                      />
                    </Link>
                    <div className="min-w-0">
                      <div className="flex justify-between gap-4">
                        <Link
                          to={`/product/${product.slug}`}
                          className="font-display text-xl text-[#14120F] hover:text-[#C2A477]"
                          dir="ltr"
                        >
                          {product.name}
                        </Link>
                        <p className="shrink-0 tabular-nums text-sm tracking-widest text-[#14120F]">
                          {formatPrice(product.price * line.qty)}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-[#594630]">
                        {t('size')}: {line.size} · {displayColour}
                        {displayCode ? ` (${displayCode})` : ''}
                      </p>
                      {(line.customisation?.isAiPreview ||
                        line.customisation?.requiresConfirmation) && (
                        <div className="mt-2 border border-[#C2A477]/55 bg-[#E8DCC8]/35 px-3 py-1.5 text-[0.7rem] text-[#14120F]">
                          {line.customisation.previewReference ? (
                            <span className="font-medium">
                              {line.customisation.previewReference} ·{' '}
                            </span>
                          ) : null}
                          {t('colourConfirmationRequired')}
                        </div>
                      )}
                      {line.customisation && (
                        <p className="mt-1 text-[0.7rem] text-[#594630]" dir="ltr">
                          {[
                            line.customisation.garmentRegion,
                            line.customisation.embellishment,
                            line.customisation.sleeve,
                            line.customisation.length,
                            line.customisation.notes,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                      <div className="mt-4 flex items-center gap-6">
                        <div className="flex items-center border border-[#E8DCC8] bg-[#F8F4EC]">
                          <button
                            type="button"
                            aria-label={t('decreaseQuantity')}
                            onClick={() =>
                              setQty(line.slug, line.size, line.qty - 1, line.colour)
                            }
                            className="flex h-11 w-11 items-center justify-center text-[#14120F] transition-colors hover:bg-[#E8DCC8]/40 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center tabular-nums text-sm">
                            {line.qty}
                          </span>
                          <button
                            type="button"
                            aria-label={t('increaseQuantity')}
                            onClick={() =>
                              setQty(line.slug, line.size, line.qty + 1, line.colour)
                            }
                            className="flex h-11 w-11 items-center justify-center text-[#14120F] transition-colors hover:bg-[#E8DCC8]/40 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeFromBag(line.slug, line.size, line.colour)
                          }
                          className="text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F] cursor-pointer"
                        >
                          {t('remove')}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="h-fit border border-[#E8DCC8] bg-[#F8F4EC] p-8">
              <div className="flex items-baseline justify-between">
                <span className="eyebrow text-[#594630]">{t('subtotal')}</span>
                <span className="tabular-nums font-display text-2xl text-[#14120F]">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <p className="mt-2 text-xs text-[#594630]">
                {currencyCode !== 'USD'
                  ? `${formatUSD(subtotal)} USD base · ${t('estimatedConversionNote')}`
                  : t('usd')}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#594630]">
                {t('shippingNote')}
              </p>

              <div className="hairline my-6" />

              <p className="text-xs text-[#594630]">
                {t('regionLabel')}:{' '}
                <span className="text-[#14120F]">{pick(currentRegion.name)}</span>
              </p>
              <p className="mt-1 text-xs text-[#594630]">
                {pick(currentRegion.dispatchNote)}
              </p>

              <p className="mt-5 text-sm leading-relaxed text-[#594630]">
                {t('orderNote')}
              </p>

              <Link
                to="/checkout"
                onClick={() => setExpressBuyLine(null)}
                className={luxButtonClass('dark', 'mt-6 w-full')}
              >
                {t('proceedToCheckout')}
              </Link>

              <Link
                to="/shop"
                className={luxButtonClass('outline', 'mt-3 w-full')}
              >
                {t('continueShopping')}
              </Link>

              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  addEnquiry('order', {
                    destination: currentRegion.name.en,
                    subtotal: formatUSD(subtotal),
                    items: lines
                      .map((l) => {
                        const code =
                          l.colourCode || l.customisation?.colourCode || '';
                        const ref = l.customisation?.previewReference || '';
                        return `${l.slug} (${l.colour || 'Signature'}${
                          code ? ` ${code}` : ''
                        }, ${l.size} x ${l.qty}${ref ? `, ${ref}` : ''})`;
                      })
                      .join(', '),
                  })
                }
                className="mt-4 block text-center text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F]"
              >
                {t('askConcierge')}
              </a>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Layers } from 'lucide-react';
import { type Product } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { LuxuryImage } from './BrandWordmark';
import { QuickBuyModal } from './QuickBuyModal';

export function ProductCard({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const { t } = useLang();
  const {
    isWishlisted,
    toggleWishlist,
    isCompared,
    toggleCompare,
    showToast,
    formatPrice,
  } = useStore();
  const [quickOpen, setQuickOpen] = useState(false);

  const [primaryImage, secondaryImage] = product.images;
  const saved = isWishlisted(product.slug);
  const compared = isCompared(product.slug);

  const isOutOfStock =
    product.status === 'out_of_stock' ||
    (typeof product.stockQty === 'number' && product.stockQty <= 0);
  const regularUsd = product.regularPrice ?? product.price;
  const hasSale =
    typeof product.salePrice === 'number' &&
    product.salePrice > 0 &&
    product.salePrice < regularUsd;

  const badgeLabel = isOutOfStock
    ? 'Out of Stock'
    : product.badges.includes('Exclusive') || product.isExclusive
      ? 'Exclusive'
      : product.badges.includes('Bestseller')
        ? t('badgeBestseller')
        : product.badges.includes('New')
          ? t('badgeNew')
          : null;

  const previewSwatches = product.fabricSwatches.slice(0, 6);

  const handleToggleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.slug);
    showToast(saved ? t('unsaveCreation') : t('saveCreation'), product.name);
  };

  const handleToggleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(product.slug);
    showToast(
      compared ? t('removedFromCompare') : t('addedToCompare'),
      product.name
    );
  };

  const handleOpenQuick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickOpen(true);
  };

  return (
    <>
      <article className="group flex flex-col">
        <div className="relative aspect-[3/4] overflow-hidden border border-[#D4D0C8]/75 bg-[#F8F4EC] transition-all duration-500 ease-out group-hover:-translate-y-0.5 group-hover:border-[#C2A477]/70">
          <Link
            to={`/product/${product.slug}`}
            className="block h-full w-full"
            aria-label={product.name}
          >
            <LuxuryImage
              src={primaryImage}
              alt={`${product.name} — Maison Shamima luxury abaya`}
              fallbackTitle={product.name}
              loading={priority ? 'eager' : 'lazy'}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.03]"
            />
            {secondaryImage && (
              <LuxuryImage
                src={secondaryImage}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-[1100ms] ease-out group-hover:opacity-100"
              />
            )}
          </Link>

          {badgeLabel && (
            <span className="eyebrow pointer-events-none absolute start-3 top-3 border border-[#E8DCC8]/80 bg-[#F8F4EC]/92 px-2.5 py-1 text-[11px] text-[#29211C]">
              {badgeLabel}
            </span>
          )}

          <div className="absolute end-3 top-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={handleToggleSave}
              aria-label={saved ? t('unsaveCreation') : t('saveCreation')}
              className="flex h-11 w-11 md:h-10 md:w-10 items-center justify-center bg-[#F8F4EC]/92 text-[#14120F] transition-colors duration-200 hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
            >
              <Heart
                className="h-4 w-4"
                strokeWidth={1.35}
                fill={saved ? 'currentColor' : 'none'}
              />
            </button>

            <button
              type="button"
              onClick={handleToggleCompare}
              aria-pressed={compared}
              aria-label={`${t('addToCompare')}: ${product.name}`}
              title={t('addToCompare')}
              className={`flex h-11 w-11 md:h-10 md:w-10 items-center justify-center transition-colors duration-200 cursor-pointer ${
                compared
                  ? 'bg-[#14120F] text-[#C2A477]'
                  : 'bg-[#F8F4EC]/92 text-[#14120F] hover:bg-[#C2A477] hover:text-[#14120F]'
              }`}
            >
              <Layers className="h-4 w-4" strokeWidth={1.35} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenQuick}
            className="absolute inset-x-0 bottom-0 z-10 flex h-11 lg:h-10 translate-y-0 lg:translate-y-full items-center justify-center bg-[#14120F]/92 px-3 text-[11px] font-medium uppercase tracking-[0.18em] text-[#F8F4EC] transition-all duration-300 hover:bg-[#C2A477] hover:text-[#14120F] lg:group-hover:translate-y-0 focus-visible:translate-y-0 cursor-pointer"
          >
            {t('quickViewBuy')}
          </button>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="mt-4 flex flex-1 flex-col items-center justify-between text-center"
        >
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1.5">
              {previewSwatches.map((sw) => (
                <span
                  key={sw.name}
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#14120F]/20"
                  style={{ background: sw.gradient || sw.hex }}
                  title={sw.name}
                  aria-hidden="true"
                />
              ))}
              {product.fabricSwatches.length > previewSwatches.length && (
                <span className="text-[11px] tabular-nums text-[#594630]">
                  +{product.fabricSwatches.length - previewSwatches.length}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[11px] tracking-[0.12em] uppercase text-[#594630]">
              {product.colour} · {product.fabricSwatches.length} Shades
            </p>
            <h3
              className="mt-1.5 line-clamp-2 min-h-[2.75rem] font-display text-xl leading-snug text-[#14120F] transition-colors duration-300 group-hover:text-[#594630]"
              dir="ltr"
            >
              {product.name}
            </h3>
          </div>
          <p className="mt-2 tabular-nums text-sm tracking-[0.14em] text-[#594630]">
            <span>{formatPrice(product.price)}</span>
            {hasSale && (
              <span className="ms-2 text-xs line-through opacity-60">
                {formatPrice(regularUsd)}
              </span>
            )}
          </p>
        </Link>
      </article>

      <QuickBuyModal
        product={product}
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
      />
    </>
  );
}

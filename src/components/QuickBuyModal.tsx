import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import {
  ABAYA_SIZES,
  COLOUR_FAMILIES,
  type ColourFamily,
  type FabricSwatchOption,
  type Product,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { LuxuryImage } from './BrandWordmark';
import { luxButtonClass } from './Motion';

interface QuickBuyModalProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
}

export function QuickBuyModal({ product, open, onClose }: QuickBuyModalProps) {
  const { t } = useLang();
  const navigate = useNavigate();
  const {
    addToBag,
    openBag,
    setExpressBuyLine,
    formatPrice,
    recolourConfig,
    showToast,
  } = useStore();

  const [selectedColour, setSelectedColour] = useState('');
  const [selectedHex, setSelectedHex] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [sizeError, setSizeError] = useState(false);
  const [activeFamily, setActiveFamily] = useState<'ALL' | ColourFamily>('ALL');
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open || !product) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const first = product.fabricSwatches[0];
    setSelectedColour(product.colour);
    setSelectedHex(first?.hex ?? '#14120F');
    setSelectedSize('');
    setSizeError(false);
    setActiveFamily('ALL');
  }, [open, product]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  const swatches = useMemo(() => {
    if (!product) return [];
    const globalSet = new Set(recolourConfig.enabledColourNames);
    const rule = recolourConfig.productAllowedColours[product.slug];
    const hasRule = Array.isArray(rule) && rule.length > 0;
    const ruleSet = hasRule ? new Set(rule) : null;
    return product.fabricSwatches.filter((s) => {
      if (s.availability === 'photographed') return true;
      if (recolourConfig.enabledColourNames.length > 0 && !globalSet.has(s.name)) {
        return false;
      }
      if (ruleSet && !ruleSet.has(s.name)) return false;
      return true;
    });
  }, [product, recolourConfig.enabledColourNames, recolourConfig.productAllowedColours]);

  const availableSizes = useMemo(() => {
    const sizeList = product?.sizes;
    if (!sizeList?.length) return ABAYA_SIZES;
    const matched = ABAYA_SIZES.filter((s) => sizeList.includes(s.code));
    return matched.length > 0 ? matched : ABAYA_SIZES;
  }, [product]);

  if (!open || !product) return null;

  const activeColour = selectedColour || product.colour;
  const activeSwatch: FabricSwatchOption | undefined =
    swatches.find((s) => s.name === activeColour) ?? swatches[0];
  const activeHex = (selectedHex || activeSwatch?.hex || '#E8DCC8').toUpperCase();
  const filteredSwatches =
    activeFamily === 'ALL'
      ? swatches
      : swatches.filter((s) => s.family === activeFamily);
  const selectedSizeSpec = availableSizes.find((s) => s.code === selectedSize);

  const buildLine = () => ({
    slug: product.slug,
    size: selectedSize,
    qty: 1,
    colour: activeColour,
    colourCode: activeHex,
    customisation: {
      colour: activeColour,
      colourCode: activeHex,
      requiresConfirmation: activeSwatch?.availability === 'made-to-order' || undefined,
    },
  });

  const handleBuyNow = () => {
    if (!selectedSize) {
      setSizeError(true);
      showToast(t('selectSize'));
      return;
    }
    setExpressBuyLine(buildLine());
    onClose();
    navigate('/checkout?mode=express');
  };

  const handleAddToBag = () => {
    if (!selectedSize) {
      setSizeError(true);
      showToast(t('selectSize'));
      return;
    }
    const outcome = addToBag(buildLine());
    if (outcome === 'blocked') return;
    if (outcome === 'added') {
      showToast(t('added'), `${product.name} · ${activeColour} · ${selectedSize}`);
    }
    onClose();
    openBag();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14120F]/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('quickViewBuy')} — ${product.name}`}
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-[#C2A477]/65 bg-[#F8F4EC] text-[#14120F] shadow-2xl md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="absolute end-4 top-4 z-10 flex h-11 w-11 items-center justify-center border border-[#E8DCC8] bg-[#F8F4EC]/95 text-[#14120F] transition-colors hover:border-[#C2A477] hover:text-[#594630] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left Image */}
        <div className="bg-[#E8DCC8]/30 md:col-span-5">
          <div className="aspect-[3/4] h-full w-full overflow-hidden">
            <LuxuryImage
              src={product.images[0]}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Right Quick Configure */}
        <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
          <div>
            <p className="eyebrow text-[0.58rem] text-[#594630]">
              {product.status === 'out_of_stock' || (typeof product.stockQty === 'number' && product.stockQty <= 0)
                ? 'Currently Out of Stock'
                : product.availability}
            </p>
            <h2 className="mt-1.5 font-display text-2xl text-[#14120F] sm:text-3xl" dir="ltr">
              {product.name}
            </h2>
            <p className="mt-2 tabular-nums text-lg tracking-[0.12em] text-[#14120F]">
              <span>{formatPrice(product.price)}</span>
              {typeof product.salePrice === 'number' &&
                product.salePrice > 0 &&
                product.salePrice < (product.regularPrice ?? product.price) && (
                  <span className="ms-2 text-sm text-[#594630] line-through">
                    {formatPrice(product.regularPrice ?? product.price)}
                  </span>
                )}
            </p>
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#594630]" dir="ltr">
              {product.description}
            </p>

            {/* Unified Shade Selector */}
            <div className="mt-5 border-t border-[#E8DCC8] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="eyebrow text-[0.58rem] text-[#14120F]">
                  {t('fabricShadeChart')} ({swatches.length})
                </span>
                <span className="flex items-center gap-1.5 text-xs text-[#14120F]">
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-[#14120F]/20"
                    style={{ background: activeSwatch?.gradient || activeHex }}
                  />
                  <span className="font-medium">{activeColour}</span>
                  <span className="tabular-nums text-[0.65rem] text-[#594630]">
                    {activeHex}
                  </span>
                </span>
              </div>

              <div className="mt-2.5 flex gap-1 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setActiveFamily('ALL')}
                  className={`whitespace-nowrap shrink-0 border px-2 py-0.5 text-[0.56rem] uppercase tracking-wider cursor-pointer ${
                    activeFamily === 'ALL'
                      ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                      : 'border-[#E8DCC8] bg-[#F8F4EC] text-[#594630]'
                  }`}
                >
                  {t('all')} ({swatches.length})
                </button>
                {COLOUR_FAMILIES.map((fam) => {
                  const active = activeFamily === fam;
                  return (
                    <button
                      key={fam}
                      type="button"
                      onClick={() => setActiveFamily(fam)}
                      className={`whitespace-nowrap shrink-0 border px-2 py-0.5 text-[0.56rem] uppercase tracking-wider cursor-pointer ${
                        active
                          ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                          : 'border-[#E8DCC8] bg-[#F8F4EC] text-[#594630]'
                      }`}
                    >
                      {fam.replace(' Collection', '').replace(' & Special Shades', '')}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto border border-[#E8DCC8] bg-white/60 p-2 sm:grid-cols-3">
                {filteredSwatches.map((swatch) => {
                  const selected = activeColour === swatch.name;
                  return (
                    <button
                      key={swatch.name}
                      type="button"
                      onClick={() => {
                        setSelectedColour(swatch.name);
                        setSelectedHex(swatch.hex);
                      }}
                      className={`flex items-center gap-1.5 border px-2 py-1.5 text-start text-[0.68rem] transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#14120F] bg-[#E8DCC8]/75 text-[#14120F]'
                          : 'border-[#E8DCC8]/70 bg-[#F8F4EC] text-[#29211C] hover:border-[#C2A477]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#14120F]/20"
                        style={{ background: swatch.gradient || swatch.hex }}
                      />
                      <span className="truncate">{swatch.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Paired Size Selection */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <span className="eyebrow text-[0.58rem] text-[#14120F]">
                  {t('selectYourSize')} · {t('abayaLengthHint')}
                </span>
              </div>
              <div
                className={`mt-2 grid grid-cols-3 sm:grid-cols-5 gap-1.5 ${
                  sizeError ? 'ring-1 ring-[#8A2331] p-1 bg-[#8A2331]/5' : ''
                }`}
              >
                {availableSizes.map((spec) => {
                  const selected = selectedSize === spec.code;
                  return (
                    <button
                      key={spec.code}
                      type="button"
                      onClick={() => {
                        setSelectedSize(spec.code);
                        setSizeError(false);
                      }}
                      className={`min-h-[44px] whitespace-nowrap shrink-0 border px-1 py-2 text-[0.68rem] font-medium tracking-[0.1em] transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                          : 'border-[#E8DCC8] bg-[#F8F4EC] text-[#14120F] hover:border-[#C2A477]'
                      }`}
                    >
                      {spec.label} / {spec.number}
                    </button>
                  );
                })}
              </div>
              <p className={`mt-1.5 text-[0.68rem] ${sizeError ? 'text-[#8A2331]' : 'text-[#594630]'}`}>
                {selectedSizeSpec
                  ? `${selectedSizeSpec.code} · Length ${selectedSizeSpec.lengthIn} (${selectedSizeSpec.lengthCm})`
                  : sizeError
                    ? t('selectSize')
                    : 'Choose paired abaya length & fit'}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2.5 border-t border-[#E8DCC8] pt-5">
            {product.status === 'out_of_stock' || (typeof product.stockQty === 'number' && product.stockQty <= 0) ? (
              <div className="space-y-3 border border-[#E8DCC8] bg-[#E8DCC8]/35 px-4 py-3 text-center text-xs text-[#594630]">
                <p>Currently out of stock. Commission a made-to-measure piece with our atelier.</p>
                <Link
                  to={`/bespoke?garment=${encodeURIComponent(product.name)}`}
                  onClick={onClose}
                  className={luxButtonClass('dark', 'w-full')}
                >
                  {t('requestBespokeCreation')}
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="flex min-h-[46px] flex-1 items-center justify-center whitespace-nowrap border border-[#C2A477] bg-[#C2A477] px-5 text-[0.65rem] font-medium uppercase tracking-[0.2em] text-[#14120F] transition-colors hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
                >
                  {t('buyNow')}
                </button>
                <button
                  type="button"
                  onClick={handleAddToBag}
                  className={luxButtonClass('dark', 'flex-1 whitespace-nowrap min-h-[46px]')}
                >
                  {t('addToBag')}
                </button>
              </div>
            )}
            <Link
              to={`/product/${product.slug}`}
              onClick={onClose}
              className="inline-flex w-full items-center justify-center gap-1.5 py-1.5 text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F]"
            >
              <span>Full Abaya Details &amp; Bespoke Sizing</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

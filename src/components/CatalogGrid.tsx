import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import {
  COLLECTIONS,
  sortProducts,
  type Product,
  type SortOption,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';
import { Reveal } from './Motion';

type PriceFilter = 'ALL' | 'UNDER_350' | '350_450' | 'OVER_450';
type AvailabilityFilter = 'ALL' | 'Ready for Atelier Dispatch' | 'Made to Order';

export function CatalogGrid({
  items,
  sort,
  onSort,
  activeCollection,
  searchQuery,
  onSearchChange,
}: {
  items: Product[];
  sort: SortOption;
  onSort: (next: SortOption) => void;
  activeCollection?: string;
  searchQuery?: string;
  onSearchChange?: (next: string) => void;
}) {
  const { t, pick } = useLang();
  const { compareSlugs, clearCompare, formatPrice } = useStore();
  const [selectedColour, setSelectedColour] = useState<string>('ALL');
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('ALL');
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('ALL');
  const [localSearch, setLocalSearch] = useState<string>(searchQuery ?? '');

  const activeSearch = searchQuery !== undefined ? searchQuery : localSearch;
  const setActiveSearch = (val: string) => {
    setLocalSearch(val);
    onSearchChange?.(val);
  };

  const colours = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      set.add(i.colour);
    });
    return ['ALL', ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    const q = activeSearch.trim().toLowerCase();
    const base = items.filter((item) => {
      if (q) {
        const matchesKeyword =
          item.name.toLowerCase().includes(q) ||
          item.colour.toLowerCase().includes(q) ||
          item.fabric.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.highlight.toLowerCase().includes(q) ||
          item.fabricSwatches.some((s) => s.name.toLowerCase().includes(q));
        if (!matchesKeyword) return false;
      }
      if (selectedColour !== 'ALL' && item.colour !== selectedColour) {
        return false;
      }
      if (
        availabilityFilter !== 'ALL' &&
        item.availability !== availabilityFilter
      ) {
        return false;
      }
      if (priceFilter === 'UNDER_350' && item.price >= 350) return false;
      if (priceFilter === '350_450' && (item.price < 350 || item.price > 450))
        return false;
      if (priceFilter === 'OVER_450' && item.price <= 450) return false;
      return true;
    });
    return sortProducts(base, sort);
  }, [items, activeSearch, selectedColour, priceFilter, availabilityFilter, sort]);

  const hasActiveFilter =
    Boolean(activeSearch.trim()) ||
    selectedColour !== 'ALL' ||
    priceFilter !== 'ALL' ||
    availabilityFilter !== 'ALL';

  const resetFilters = () => {
    setSelectedColour('ALL');
    setPriceFilter('ALL');
    setAvailabilityFilter('ALL');
    setActiveSearch('');
  };

  const tabClass =
    'eyebrow whitespace-nowrap shrink-0 border-b pb-2.5 transition-colors cursor-pointer';

  return (
    <section className="mx-auto max-w-7xl px-6 py-12 md:px-8 md:py-16">
      <div className="flex flex-col gap-6 border-b border-[#E8DCC8] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <nav className="flex gap-6 overflow-x-auto pb-1" aria-label="Collections">
          <Link
            to="/shop"
            className={`${tabClass} ${
              !activeCollection
                ? 'border-[#14120F] text-[#14120F]'
                : 'border-transparent text-[#594630] hover:text-[#14120F]'
            }`}
          >
            {t('all')}
          </Link>
          {COLLECTIONS.map((col) => (
            <Link
              key={col.slug}
              to={`/collections/${col.slug}`}
              className={`${tabClass} ${
                activeCollection === col.slug
                  ? 'border-[#14120F] text-[#14120F]'
                  : 'border-transparent text-[#594630] hover:text-[#14120F]'
              }`}
            >
              {pick(col.name)}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-[#594630]">
          <label className="relative flex min-w-[200px] items-center border-b border-[#E8DCC8] focus-within:border-[#C2A477]">
            <Search className="me-2 h-3.5 w-3.5 shrink-0 text-[#594630]" strokeWidth={1.5} />
            <input
              type="search"
              value={activeSearch}
              onChange={(e) => setActiveSearch(e.target.value)}
              placeholder={t('shopSearchPlaceholder')}
              aria-label={t('search')}
              className="w-full bg-transparent py-1.5 text-xs text-[#14120F] outline-none placeholder:text-[#594630]/80"
            />
            {activeSearch && (
              <button
                type="button"
                onClick={() => setActiveSearch('')}
                aria-label={t('clearFilters')}
                className="flex h-7 w-7 items-center justify-center text-[#594630] hover:text-[#14120F] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>

          <span className="tabular-nums text-xs">
            {filtered.length} {t('pieces')}
          </span>

          {colours.length > 2 && (
            <label className="flex items-center gap-2">
              <span className="eyebrow">{t('colour')}</span>
              <select
                value={selectedColour}
                onChange={(e) => setSelectedColour(e.target.value)}
                className="border-b border-[#E8DCC8] bg-transparent py-1 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
              >
                {colours.map((c) => (
                  <option key={c} value={c}>
                    {c === 'ALL' ? t('all') : c}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="flex items-center gap-2">
            <span className="eyebrow">{t('priceRange')}</span>
            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as PriceFilter)}
              className="border-b border-[#E8DCC8] bg-transparent py-1 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
            >
              <option value="ALL">{t('all')}</option>
              <option value="UNDER_350">Under {formatPrice(350)}</option>
              <option value="350_450">{formatPrice(350)} – {formatPrice(450)}</option>
              <option value="OVER_450">Over {formatPrice(450)}</option>
            </select>
          </label>

          <label className="flex items-center gap-2">
            <span className="eyebrow">{t('availabilityFilter')}</span>
            <select
              value={availabilityFilter}
              onChange={(e) =>
                setAvailabilityFilter(e.target.value as AvailabilityFilter)
              }
              className="border-b border-[#E8DCC8] bg-transparent py-1 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
            >
              <option value="ALL">{t('all')}</option>
              <option value="Ready for Atelier Dispatch">
                Ready for Atelier Dispatch
              </option>
              <option value="Made to Order">Made to Order</option>
            </select>
          </label>

          <label className="flex items-center gap-2">
            <span className="eyebrow">{t('sortBy')}</span>
            <select
              value={sort}
              onChange={(e) => onSort(e.target.value as SortOption)}
              className="border-b border-[#E8DCC8] bg-transparent py-1 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
            >
              <option value="featured">{t('sortFeatured')}</option>
              <option value="price-asc">{t('sortPriceAsc')}</option>
              <option value="price-desc">{t('sortPriceDesc')}</option>
              <option value="name">{t('sortName')}</option>
            </select>
          </label>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-[#14120F] underline underline-offset-4 hover:text-[#594630] cursor-pointer"
            >
              {t('clearFilters')}
            </button>
          )}
        </div>
      </div>

      {compareSlugs.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[#C2A477]/50 bg-[#E8DCC8]/35 px-5 py-3">
          <p className="text-xs text-[#14120F]">
            <span className="tabular-nums font-medium">{compareSlugs.length}</span> / 3{' '}
            {t('compareCreations')}
          </p>
          <div className="flex items-center gap-5">
            <Link
              to="/compare"
              className="eyebrow text-[0.65rem] text-[#14120F] underline underline-offset-4 hover:text-[#594630]"
            >
              {t('compareCreations')} →
            </Link>
            <button
              type="button"
              onClick={clearCompare}
              className="text-xs text-[#594630] hover:text-[#14120F] cursor-pointer"
            >
              {t('clearFilters')}
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-sm text-[#594630]">{t('noResults')}</p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="eyebrow mt-4 border-b border-[#14120F] pb-1 text-[#14120F] cursor-pointer"
            >
              {t('clearFilters')}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 md:gap-x-8 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product, idx) => (
            <Reveal key={product.slug} delay={(idx % 4) * 90}>
              <ProductCard product={product} priority={idx < 4} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import {
  formatUSD,
  getCollectionBySlug,
  type Product,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { LuxuryImage } from '../components/BrandWordmark';
import { luxButtonClass, PageHero } from '../components/Motion';

export function ComparePage() {
  const { t, pick } = useLang();
  const { compareSlugs, toggleCompare, clearCompare, currencyCode, formatPrice, getProductBySlugLive } = useStore();

  const comparedProducts = compareSlugs
    .map((s) => getProductBySlugLive(s))
    .filter((p): p is Product => Boolean(p));

  return (
    <>
      <PageHero
        label="MAISON SHAMIMA"
        title={t('compareCreations')}
        intro="Evaluate silhouettes, fabrication weights, crystal workmanship and signature shade options side by side."
      />

      <section className="mx-auto max-w-7xl px-6 pb-24 md:px-8">
        {comparedProducts.length === 0 ? (
          <div className="border border-[#E8DCC8] bg-[#F8F4EC] py-16 text-center">
            <p className="text-sm text-[#594630]">
              Select up to 3 creations using the compare icon on any piece to compare them here.
            </p>
            <Link to="/shop" className={luxButtonClass('outline', 'mt-8')}>
              {t('ctaDiscover')}
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-8 flex items-center justify-between">
              <p className="eyebrow text-[#594630]">
                Comparing {comparedProducts.length} / 3 Creations
              </p>
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F] cursor-pointer"
              >
                {t('clearFilters')}
              </button>
            </div>

            <div className="overflow-x-auto border border-[#E8DCC8] bg-[#F8F4EC]">
              <table className="w-full min-w-[680px] border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-[#E8DCC8]">
                    <th className="w-44 p-5 align-top text-start eyebrow text-[0.6rem] text-[#594630]">
                      Creation
                    </th>
                    {comparedProducts.map((product) => (
                      <th key={product.slug} className="p-5 align-top font-normal">
                        <div className="relative aspect-[3/4] max-w-[220px] overflow-hidden border border-[#D4D0C8] bg-[#E8DCC8]/30">
                          <Link to={`/product/${product.slug}`}>
                            <LuxuryImage
                              src={product.images[0]}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleCompare(product.slug)}
                            aria-label={`Remove ${product.name}`}
                            className="absolute end-2 top-2 flex h-10 w-10 items-center justify-center bg-[#F8F4EC]/92 text-[#14120F] hover:bg-[#C2A477] cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <Link
                          to={`/product/${product.slug}`}
                          className="mt-4 block font-display text-xl text-[#14120F] hover:text-[#C2A477]"
                          dir="ltr"
                        >
                          {product.name}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DCC8] text-xs leading-relaxed text-[#29211C]">
                  <tr>
                    <td className="eyebrow p-5 text-[0.6rem] text-[#594630]">
                      {t('priceRange')}
                    </td>
                    {comparedProducts.map((p) => (
                      <td key={p.slug} className="p-5 tabular-nums font-medium text-[#14120F]">
                        <span>
                          {formatPrice(p.price)} {currencyCode}
                        </span>
                        {currencyCode !== 'USD' && (
                          <span className="mt-0.5 block text-[0.68rem] font-normal text-[#594630]">
                            {formatUSD(p.price)} USD
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="eyebrow p-5 text-[0.6rem] text-[#594630]">
                      {t('navCollections')}
                    </td>
                    {comparedProducts.map((p) => {
                      const col = getCollectionBySlug(p.category);
                      return (
                        <td key={p.slug} className="p-5">
                          {col ? pick(col.name) : p.category}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="eyebrow p-5 text-[0.6rem] text-[#594630]">
                      {t('availabilityFilter')}
                    </td>
                    {comparedProducts.map((p) => (
                      <td key={p.slug} className="p-5">
                        <span className="font-medium text-[#14120F]">{p.availability}</span>
                        <span className="mt-1 block text-[#594630]">{p.leadTimeNote}</span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="eyebrow p-5 text-[0.6rem] text-[#594630]">
                      {t('colour')}
                    </td>
                    {comparedProducts.map((p) => (
                      <td key={p.slug} className="p-5">
                        <span>{p.colour}</span>
                        <span className="mt-1 block text-[#594630]">
                          {p.fabricSwatches.length} bespoke shade option
                          {p.fabricSwatches.length === 1 ? '' : 's'}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="eyebrow p-5 text-[0.6rem] text-[#594630]">
                      {t('fabric')}
                    </td>
                    {comparedProducts.map((p) => (
                      <td key={p.slug} className="p-5" dir="ltr">
                        {p.fabric}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="eyebrow p-5 text-[0.6rem] text-[#594630]">
                      Highlight
                    </td>
                    {comparedProducts.map((p) => (
                      <td key={p.slug} className="p-5 font-display text-sm italic" dir="ltr">
                        {p.highlight}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-5" />
                    {comparedProducts.map((p) => (
                      <td key={p.slug} className="p-5">
                        <Link
                          to={`/product/${p.slug}`}
                          className={luxButtonClass('dark', 'w-full')}
                        >
                          {t('discover')}
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { type Product } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { luxButtonClass, PageHero, SectionHeading } from '../components/Motion';
import { ProductCard } from '../components/ProductCard';

export function WishlistPage() {
  const { t } = useLang();
  const { wishlist, recentlyViewed, catalogProducts, getProductBySlugLive } = useStore();
  const savedProducts = catalogProducts.filter((p) => wishlist.includes(p.slug));
  const recentProducts = recentlyViewed
    .map((s) => getProductBySlugLive(s))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  return (
    <>
      <PageHero label="MAISON SHAMIMA" title={t('wishlist')} />

      <section className="mx-auto max-w-7xl px-6 pb-20 md:px-8">
        {savedProducts.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-[#594630]">{t('savedEmpty')}</p>
            <Link to="/shop" className={luxButtonClass('outline', 'mt-8')}>
              {t('ctaDiscover')}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:gap-x-8 lg:grid-cols-4">
            {savedProducts.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        )}
      </section>

      {recentProducts.length > 0 && (
        <section className="mx-auto max-w-7xl border-t border-[#E8DCC8] px-6 py-16 md:px-8">
          <SectionHeading label="MAISON SHAMIMA" title={t('recentlyViewed')} />
          <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 md:gap-x-8 lg:grid-cols-4">
            {recentProducts.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

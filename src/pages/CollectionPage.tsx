import React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  getCollectionBySlug,
  getProductsByCategory,
  type SortOption,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { luxButtonClass, PageHero } from '../components/Motion';
import { CatalogGrid } from '../components/CatalogGrid';

const VALID_SORTS: SortOption[] = ['featured', 'price-asc', 'price-desc', 'name'];

export function CollectionPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, pick } = useLang();
  const [searchParams, setSearchParams] = useSearchParams();

  const collection = slug ? getCollectionBySlug(slug) : undefined;
  const rawSort = searchParams.get('sort') as SortOption;
  const sort: SortOption = VALID_SORTS.includes(rawSort) ? rawSort : 'featured';

  if (!collection) {
    return (
      <section className="mx-auto max-w-2xl px-6 py-28 text-center">
        <p className="eyebrow text-[#806747]">{t('navCollections')}</p>
        <h1 className="mt-4 font-display text-4xl text-[#14120F]">
          Collection Not Found
        </h1>
        <p className="mt-4 text-sm text-[#806747]">{t('noResults')}</p>
        <Link to="/shop" className={luxButtonClass('outline', 'mt-8')}>
          {t('ctaDiscover')}
        </Link>
      </section>
    );
  }

  const handleSort = (next: SortOption) => {
    setSearchParams(next === 'featured' ? {} : { sort: next });
  };

  return (
    <>
      <PageHero
        label={t('navCollections')}
        title={pick(collection.name)}
        intro={pick(collection.intro)}
        image={collection.image}
        arabicWord={collection.arabicWord}
      />
      <CatalogGrid
        items={getProductsByCategory(collection.slug)}
        sort={sort}
        onSort={handleSort}
        activeCollection={collection.slug}
      />
    </>
  );
}

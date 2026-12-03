import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { PRODUCTS, type SortOption } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { PageHero } from '../components/Motion';
import { CatalogGrid } from '../components/CatalogGrid';

const VALID_SORTS: SortOption[] = ['featured', 'price-asc', 'price-desc', 'name'];

export function NewArrivalsPage() {
  const { t } = useLang();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawSort = searchParams.get('sort') as SortOption;
  const sort: SortOption = VALID_SORTS.includes(rawSort) ? rawSort : 'featured';

  const handleSort = (next: SortOption) => {
    setSearchParams(next === 'featured' ? {} : { sort: next });
  };

  const items = PRODUCTS.filter((p) => p.badges.includes('New'));

  return (
    <>
      <PageHero
        label={t('justArrived')}
        title={t('newArrivals')}
        intro={t('shopIntro')}
      />
      <CatalogGrid items={items} sort={sort} onSort={handleSort} />
    </>
  );
}

import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { PRODUCTS, SHOP_HERO_IMAGE, type SortOption } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { PageHero } from '../components/Motion';
import { CatalogGrid } from '../components/CatalogGrid';

const VALID_SORTS: SortOption[] = ['featured', 'price-asc', 'price-desc', 'name'];

export function ShopPage() {
  const { t } = useLang();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawSort = searchParams.get('sort') as SortOption;
  const sort: SortOption = VALID_SORTS.includes(rawSort) ? rawSort : 'featured';

  const handleSort = (next: SortOption) => {
    setSearchParams(next === 'featured' ? {} : { sort: next });
  };

  return (
    <>
      <PageHero
        label={t('shopLabel')}
        title={t('shopTitle')}
        intro={t('shopIntro')}
        image={SHOP_HERO_IMAGE}
        arabicWord="المَجمُوعَة"
      />
      <CatalogGrid items={PRODUCTS} sort={sort} onSort={handleSort} />
    </>
  );
}

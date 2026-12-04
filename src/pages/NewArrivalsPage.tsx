import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { type SortOption } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { PageHero } from '../components/Motion';
import { CatalogGrid } from '../components/CatalogGrid';

const VALID_SORTS: SortOption[] = ['featured', 'price-asc', 'price-desc', 'name'];

export function NewArrivalsPage() {
  const { t } = useLang();
  const { catalogProducts } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawSort = searchParams.get('sort') as SortOption;
  const sort: SortOption = VALID_SORTS.includes(rawSort) ? rawSort : 'featured';
  const query = searchParams.get('q') ?? '';

  const updateParams = (nextSort: SortOption, nextQuery: string) => {
    const params: Record<string, string> = {};
    if (nextSort !== 'featured') params.sort = nextSort;
    if (nextQuery.trim()) params.q = nextQuery;
    setSearchParams(params, { replace: true });
  };

  const items = catalogProducts.filter((p) => p.badges.includes('New'));

  return (
    <>
      <PageHero
        label={t('justArrived')}
        title={t('newArrivals')}
        intro={t('shopIntro')}
      />
      <CatalogGrid
        items={items}
        sort={sort}
        onSort={(next) => updateParams(next, query)}
        searchQuery={query}
        onSearchChange={(next) => updateParams(sort, next)}
      />
    </>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Col, Container, Row } from 'react-bootstrap';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import SellerCard from '@/components/seller/SellerCard';
import {
  useHomeCatalog,
  useSearchCatalog,
} from '@/components/hooks/useHomeCatalog';
import {
  DEFAULT_SELLER_SORT,
  SELLER_SORTS,
  filterSellerSummaries,
  isSellerSort,
  listSellers,
  sellerCategoryOptions,
  sellerLocationOptions,
  sortSellerSummaries,
} from '@/lib/sellers';
import type { SellerSort } from '@/lib/sellers';

const PAGE_SIZE = 12;
const DEBOUNCE_MS = 200;
const MAX_QUERY_LENGTH = 100;

type UrlState = {
  q: string;
  category: string;
  location: string;
  sort: SellerSort;
};

const first = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || '';

export default function SellersPage() {
  const router = useRouter();
  const { isReady, query } = router;
  const { loading, error } = useHomeCatalog();
  const catalog = useSearchCatalog();

  const sellers = useMemo(() => listSellers(catalog), [catalog]);
  const categoryOptions = useMemo(
    () => sellerCategoryOptions(sellers),
    [sellers],
  );
  const locationOptions = useMemo(
    () => sellerLocationOptions(sellers),
    [sellers],
  );

  // The URL is the single source of truth. Unknown category/location/sort values are ignored.
  const urlQ = isReady ? first(query.q).slice(0, MAX_QUERY_LENGTH) : '';
  const requestedCategory = isReady ? first(query.category).toLowerCase() : '';
  const requestedLocation = isReady ? first(query.location).toLowerCase() : '';
  const requestedSort = isReady ? first(query.sort) : '';
  const category =
    categoryOptions.find(
      (option) => option.value.toLowerCase() === requestedCategory,
    )?.value ?? '';
  const location =
    locationOptions.find(
      (option) => option.value.toLowerCase() === requestedLocation,
    )?.value ?? '';
  const sort: SellerSort = isSellerSort(requestedSort)
    ? requestedSort
    : DEFAULT_SELLER_SORT;

  const results = useMemo(
    () =>
      sortSellerSummaries(
        filterSellerSummaries(sellers, { q: urlQ, category, location }),
        sort,
      ),
    [sellers, urlQ, category, location, sort],
  );

  // "Show more": the page count belongs to one filter combination and starts over when it changes.
  const filterKey = [urlQ, category, location, sort].join('\u0000');
  const [expanded, setExpanded] = useState({ key: filterKey, pages: 1 });
  const pages = expanded.key === filterKey ? expanded.pages : 1;
  const visible = results.slice(0, pages * PAGE_SIZE);

  // The search box is typed into immediately; the URL (and so the results) follow after a short pause.
  const [input, setInput] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastQ = useRef('');
  const latest = useRef<UrlState>({ q: urlQ, category, location, sort });
  const routerRef = useRef(router);

  useEffect(() => {
    latest.current = { q: urlQ, category, location, sort };
    routerRef.current = router;
  });

  const writeUrl = useRef((patch: Partial<UrlState>) => {
    const next = { ...latest.current, ...patch };
    const params: Record<string, string> = {};
    if (next.q) params.q = next.q;
    if (next.category) params.category = next.category;
    if (next.location) params.location = next.location;
    if (next.sort !== DEFAULT_SELLER_SORT) params.sort = next.sort;

    const current = routerRef.current;
    current.replace({ pathname: current.pathname, query: params }, undefined, {
      shallow: true,
      scroll: false,
    });
  }).current;

  // URL -> box (first load, back/forward). Our own commits are recorded in lastQ so they do not echo back.
  useEffect(() => {
    if (!isReady || urlQ === lastQ.current) return;
    lastQ.current = urlQ;
    setInput(urlQ);
  }, [isReady, urlQ]);

  // Box -> URL, debounced.
  useEffect(() => {
    if (!isReady) return;

    const next = input.trim().slice(0, MAX_QUERY_LENGTH);
    if (next === urlQ) return;

    const timer = window.setTimeout(() => {
      lastQ.current = next;
      writeUrl({ q: next });
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [input, urlQ, isReady, writeUrl]);

  const commitQuery = (value: string) => {
    lastQ.current = value;
    writeUrl({ q: value });
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    commitQuery(input.trim().slice(0, MAX_QUERY_LENGTH));
  };

  const clearSearch = () => {
    setInput('');
    commitQuery('');
    inputRef.current?.focus();
  };

  const clearAll = () => {
    setInput('');
    lastQ.current = '';
    writeUrl({ q: '', category: '', location: '', sort: DEFAULT_SELLER_SORT });
  };

  const hasFilters = !!(urlQ || category || location);
  const isModified = hasFilters || sort !== DEFAULT_SELLER_SORT;
  const panelCount =
    Number(!!category) +
    Number(!!location) +
    Number(sort !== DEFAULT_SELLER_SORT);

  const countText =
    visible.length < results.length
      ? 'Showing ' +
        visible.length +
        ' of ' +
        results.length +
        (hasFilters ? ' matching' : '') +
        ' sellers'
      : 'Showing ' + results.length + ' of ' + sellers.length + ' sellers';

  let body;
  if (loading) {
    body = <p role="status">Loading products…</p>;
  } else if (error) {
    body = (
      <p role="alert">
        Could not load the full catalog. Please refresh to try again.
      </p>
    );
  } else {
    body = (
      <>
        <div className="sellers-toolbar">
          <form className="sellers-search" role="search" onSubmit={onSubmit}>
            <label htmlFor="sellers-search-input" className="visually-hidden">
              Search sellers
            </label>
            <Search size={18} className="sellers-search-icon" aria-hidden />
            <input
              id="sellers-search-input"
              ref={inputRef}
              type="search"
              className="sellers-search-input"
              autoComplete="off"
              placeholder="Search sellers by name, city or category"
              maxLength={MAX_QUERY_LENGTH}
              value={input}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setInput(event.target.value)
              }
            />
            {input && (
              <button
                type="button"
                className="sellers-search-clear"
                aria-label="Clear search"
                onClick={clearSearch}
              >
                <X size={16} aria-hidden />
              </button>
            )}
          </form>

          <button
            type="button"
            className="sellers-filters-toggle"
            aria-expanded={filtersOpen}
            aria-controls="sellers-filters"
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <SlidersHorizontal size={16} aria-hidden /> Filters
            {panelCount > 0 && ' (' + panelCount + ')'}
          </button>
        </div>

        <div
          id="sellers-filters"
          className={'sellers-filters' + (filtersOpen ? ' is-open' : '')}
        >
          <div className="sellers-field">
            <label htmlFor="sellers-category">Category</label>
            <select
              id="sellers-category"
              className="form-select sellers-select"
              value={category}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                writeUrl({ category: event.target.value })
              }
            >
              <option value="">All categories</option>
              {categoryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.value} ({option.count})
                </option>
              ))}
            </select>
          </div>

          <div className="sellers-field">
            <label htmlFor="sellers-location">Location</label>
            <select
              id="sellers-location"
              className="form-select sellers-select"
              value={location}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                writeUrl({ location: event.target.value })
              }
            >
              <option value="">All locations</option>
              {locationOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.value} ({option.count})
                </option>
              ))}
            </select>
          </div>

          <div className="sellers-field">
            <label htmlFor="sellers-sort">Sort by</label>
            <select
              id="sellers-sort"
              className="form-select sellers-select"
              value={sort}
              onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                const value = event.target.value;
                if (isSellerSort(value)) writeUrl({ sort: value });
              }}
            >
              {SELLER_SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {isModified && (
            <button
              type="button"
              className="sellers-clear-all"
              onClick={clearAll}
            >
              Clear all filters
            </button>
          )}
        </div>

        <p className="sellers-count" role="status" aria-live="polite">
          {countText}
        </p>

        {results.length > 0 ? (
          <>
            <Row className="g-3">
              {visible.map((seller) => (
                <Col
                  key={seller.id ? 'id:' + seller.id : 'name:' + seller.name}
                  xs={12}
                  md={6}
                  lg={4}
                >
                  <SellerCard seller={seller} variant="detailed" />
                </Col>
              ))}
            </Row>

            {visible.length < results.length && (
              <div className="sellers-more">
                <button
                  type="button"
                  className="sellers-more-btn"
                  onClick={() =>
                    setExpanded({ key: filterKey, pages: pages + 1 })
                  }
                >
                  Show more sellers
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="sellers-empty">
            <p className="sellers-empty-title">No sellers found</p>
            <p>Try a different search or remove some filters.</p>
            {hasFilters && (
              <button
                type="button"
                className="sellers-more-btn"
                onClick={clearAll}
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </>
    );
  }

  return (
    <Container className="py-4">
      <Head>
        <title>Sellers | Simcocart</title>
      </Head>
      <h1 className="product-listing-title mb-4">Sellers</h1>
      {body}
    </Container>
  );
}
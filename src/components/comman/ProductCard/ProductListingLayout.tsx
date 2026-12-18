import { useEffect, useMemo, useState } from 'react';
import { Row, Col, Offcanvas } from 'react-bootstrap';
import Link from 'next/link';
import { SlidersHorizontal, X } from 'lucide-react';
import FilterPanel, { productFilters, type FilterConfig } from '../FilterPanel/FilterPanel';
import type { Merchandising } from '@/lib/merchandising';
import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import { useFacets, useProductFilters, withFacetCounts, sortLabels, toggleFilter, type Product, type ActiveFilters } from '@/components/hooks/useProductFilters';
import { useUrlFilterSync } from '@/components/hooks/useUrlFilterSync';
import ProductGrid from './ProductGrid';
import ProductCard from './ProductCard';
import FilterDrawer, { type CategoryNav } from '../FilterPanel/FilterDrawer';

interface Props {
  title: string;
  products: Product[];
  filters?: FilterConfig[];
  search?: boolean;
  home?: boolean;
  nav?: CategoryNav; // category choice inside the filter drawer
  exclusive?: boolean; // use only the passed filters
  defaultSort?: string; // sort applied when the URL has none
  ranks?: Record<string, number>; // slug -> rank badge shown on the card
  titleAs?: 'h1' | 'h2'; // use h2 when the page already has its own h1
  clearNow?: boolean; // drawer's Clear applies immediately (no extra Apply tap)
}

const defaults: Merchandising = {};
export default function ProductListingLayout({ title, products, filters = productFilters, search, home, exclusive, nav, defaultSort, ranks, titleAs, clearNow }: Props) {
  const Heading = titleAs ?? 'h1';
  const { settings = defaults } = useHomeCatalog();
  const fields = useMemo(() => exclusive || filters === productFilters ? filters : [
    ...filters, ...productFilters.filter(f => !filters.some(item => item.key === f.key)),
  ], [filters, exclusive]);
  const facets = useFacets(products, fields, settings, home);
  const config = settings.sorts;
  const hasEstimates = products.some(product => product.delivery?.minutes != null);
  // 'newest' is opt-in: only the New Releases page (defaultSort='newest') offers it.
  const sorts = Object.keys(sortLabels).filter(key => (key !== 'newest' || defaultSort === 'newest') && config?.[key]?.visible !== false)
    .sort((a,b) => (config?.[a]?.order ?? 0) - (config?.[b]?.order ?? 0));
  if (!sorts.length) sorts.push('relevance');
  if (defaultSort && sorts.includes(defaultSort)) sorts.unshift(...sorts.splice(sorts.indexOf(defaultSort), 1));
  const { active, sort, update } = useUrlFilterSync(facets, sorts);
  const results = useProductFilters(products, active, sort, settings);
  const [draft, setDraft] = useState<ActiveFilters | null>(null);
  // Seller location / delivery speed options show how many products each would leave.
  const counted = useMemo(() => withFacetCounts(products, facets, active, settings), [products, facets, active, settings]);
  const chips = facets.flatMap(field => (active[field.key] ?? []).map(value => ({
    field, value, label: field.options?.find(o => o.value === value)?.label ?? value.replace(':', ' ₹'),
  })));

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 992px)');
    const close = () => setDraft(null);
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, []);

  const [filterOpen, setFilterOpen] = useState(false);

  const panel = (values: ActiveFilters, commit: (next: ActiveFilters) => void) => (
    <FilterPanel productCount={home ? results.length : undefined}
      filters={values === active ? counted : withFacetCounts(products, facets, values, settings)} activeFilters={values} onClearAll={() => commit({})}
      onFilterChange={(field, value) => commit(toggleFilter(values, field, value))} />
  );

  if (home) {
    const names: Record<string, string> = { relevance: 'Recommended', 'price-low': 'Lowest price', 'price-high': 'Highest price' };
    const choices = sorts.map(value => ({
      value, label: config?.[value]?.label || names[value] || sortLabels[value],
      disabled: value === 'fastest' && !hasEstimates,
    }));
    return (
      <section className="catalog-section catalog-listing">
        <Row className="align-items-center mb-3">
          <Col><Heading className="product-listing-title">{title}</Heading></Col>
          <Col xs="auto">
            <button type="button" className="filter-trigger" aria-haspopup="dialog" onClick={() => setFilterOpen(true)}>
              Filter{chips.length ? ` (${chips.length})` : ''}
              <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
                <path d="M0 3h18M0 11h18" stroke="currentColor" strokeWidth="1.5" />
                <path d="M10 0h5v6h-5zM3 8h5v6H3z" fill="currentColor" />
              </svg>
            </button>
          </Col>
        </Row>
        {results.length ? (
          <Row xs={1} sm={2} lg={3} xl={4} className="g-3">
            {results.map(product => <Col key={product.slug}><ProductCard product={product} rank={ranks?.[product.slug]} /></Col>)}
          </Row>
        ) : (
          <div className="product-grid-empty">
            <p>No products match these filters.</p>
            <button type="button" className="filter-trigger" onClick={() => update({})}>Reset filters</button>
          </div>
        )}
        {filterOpen && (
          <FilterDrawer nav={nav} clearApplies={exclusive || clearNow} onClose={() => setFilterOpen(false)} products={products} settings={settings}
            fields={facets} sorts={choices} active={active} sort={sort} onApply={update} />
        )}
      </section>
    );
  }

  return (
    <section className="catalog-section catalog-listing">
      <Row className="align-items-center gy-2 mb-3">
        <Col xs={12} md>
          <Heading className="product-listing-title">{title}</Heading>
          {!home && <span className="catalog-count" role="status">{results.length} {results.length === 1 ? 'result' : 'results'}</span>}
        </Col>
        <Col xs={12} md="auto" className="d-flex align-items-center gap-2 catalog-tools">
          <button className="catalog-filter d-lg-none" onClick={() => setDraft(active)}>
            <SlidersHorizontal size={16} /> Filters{!home && chips.length ? ' (' + chips.length + ')' : ''}
          </button>
          {!home && <span className="d-none d-lg-inline">Sort by</span>}
          <select aria-label="Sort by" className="product-listing-sort" value={sort}
            onChange={event => update(active, event.target.value)}>
            {sorts.map(key => <option key={key} value={key} disabled={key === 'fastest' && !hasEstimates}>{home && key === 'relevance' && 'Sort by: '}{config?.[key]?.label || sortLabels[key]}</option>)}
          </select>
        </Col>
      </Row>
      <Row className="g-3">
        <Col lg={3} className="d-none d-lg-block">{panel(active, update)}</Col>
        <Col xs={12} lg={9}>
          {!home && !!chips.length && (
            <div className="catalog-chips d-flex flex-wrap gap-2 mb-3">
              {chips.map(({ field, value, label }) => (
                <button key={field.key + value} aria-label={'Remove ' + label}
                  onClick={() => update(toggleFilter(active, field, value))}>
                  {field.label === label ? label : field.label + ' · ' + label}<X size={14} />
                </button>
              ))}
              <button onClick={() => update({})}>Clear all filters</button>
            </div>
          )}
          {results.length ? <ProductGrid products={results} ranks={ranks} /> : (
            <div className="product-grid-empty">
              <p>No products match {chips.length ? 'these filters' : 'your search'}.</p>
              {home ? null : chips.length ? <button className="catalog-filter" onClick={() => update({})}>Reset filters</button>
                : search && <Link href="/search">Browse all products</Link>}
            </div>
          )}
        </Col>
      </Row>
      <Offcanvas show={draft !== null} onHide={() => setDraft(null)} className="catalog-drawer"
        aria-labelledby="catalog-drawer-title" scroll={false}>
        <Offcanvas.Header closeButton>
          <Offcanvas.Title id="catalog-drawer-title">Refine results</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="pt-0">{panel(draft ?? active, setDraft)}</Offcanvas.Body>
        <div className="p-3">
          <button className="filter-panel-apply-btn" onClick={() => { update(draft ?? {}); setDraft(null); }}>
            Apply filters
          </button>
        </div>
      </Offcanvas>
    </section>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Row, Col, Offcanvas } from 'react-bootstrap';
import Link from 'next/link';
import { SlidersHorizontal, X } from 'lucide-react';
import FilterPanel, { productFilters, type FilterConfig } from '../FilterPanel/FilterPanel';
import type { Merchandising } from '@/lib/merchandising';
import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import { useFacets, useProductFilters, sortLabels, toggleFilter, type Product, type ActiveFilters } from '@/components/hooks/useProductFilters';
import { useUrlFilterSync } from '@/components/hooks/useUrlFilterSync';
import ProductGrid from './ProductGrid';

interface Props {
  title: string;
  products: Product[];
  filters?: FilterConfig[];
  search?: boolean;
  home?: boolean;
}

const defaults: Merchandising = {};
export default function ProductListingLayout({ title, products, filters = productFilters, search, home }: Props) {
  const { settings = defaults } = useHomeCatalog();
  const fields = useMemo(() => filters === productFilters ? filters : [
    ...filters, ...productFilters.filter(f => !filters.some(item => item.key === f.key)),
  ], [filters]);
  const facets = useFacets(products, fields, settings, home);
  const config = settings.sorts;
  const hasEstimates = products.some(product => product.delivery?.minutes != null);
  const sorts = Object.keys(sortLabels).filter(key => config?.[key]?.visible !== false)
    .sort((a,b) => (config?.[a]?.order ?? 0) - (config?.[b]?.order ?? 0));
  if (!sorts.length) sorts.push('relevance');
  const { active, sort, update } = useUrlFilterSync(facets, sorts);
  const results = useProductFilters(products, active, sort, settings);
  const [draft, setDraft] = useState<ActiveFilters | null>(null);
  const chips = facets.flatMap(field => (active[field.key] ?? []).map(value => ({
    field, value, label: field.options?.find(o => o.value === value)?.label ?? value.replace(':', ' ₹'),
  })));

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 992px)');
    const close = () => setDraft(null);
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, []);

  const panel = (values: ActiveFilters, commit: (next: ActiveFilters) => void) => (
    <FilterPanel productCount={home ? results.length : undefined} filters={facets} activeFilters={values} onClearAll={() => commit({})}
      onFilterChange={(field, value) => commit(toggleFilter(values, field, value))} />
  );

  return (
    <section className="catalog-section catalog-listing">
      <Row className="align-items-center gy-2 mb-3">
        <Col xs={12} md>
          <h1 className="product-listing-title">{title}</h1>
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
          {results.length ? <ProductGrid products={results} /> : (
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

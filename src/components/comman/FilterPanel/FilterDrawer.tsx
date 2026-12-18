import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Offcanvas, Container, Row, Col } from 'react-bootstrap';
import { ArrowLeft, ArrowRight, Minus, Plus, X } from 'lucide-react';
import type { FilterConfig } from './FilterPanel';
import { useProductFilters, withFacetCounts, toggleFilter, type ActiveFilters, type Product } from '@/components/hooks/useProductFilters';
import type { Merchandising } from '@/lib/merchandising';

export interface SortChoice { value: string; label: string; disabled?: boolean }

export interface CategoryNav {
  parent: string;
  sub: string;
  items: { slug: string; name: string; subs: { slug: string; name: string; count: number }[] }[];
}

interface Props {
  nav?: CategoryNav;
  clearApplies?: boolean;
  onClose: () => void;
  products: Product[];
  settings: Merchandising;
  fields: FilterConfig[];
  sorts: SortChoice[];
  active: ActiveFilters;
  sort: string;
  onApply: (filters: ActiveFilters, sort: string) => void;
}

const ORDER = ['gender', 'color', 'size', 'category'];
const NAMES: Record<string, [string, string]> = { color: ['Color', 'Colour'], category: ['Category', 'Product type'] };
const rank = (key: string) => (ORDER.indexOf(key) + 1) || ORDER.length + 1;
const title = (f: FilterConfig) => (NAMES[f.key]?.[0] === f.label ? NAMES[f.key][1] : f.label);

/** Mounted only while open, so the draft always starts from the applied filters. */
export default function FilterDrawer({ onClose, products, settings, fields, sorts, active, sort, onApply, clearApplies, nav }: Props) {
  const router = useRouter();
  const [pick, setPick] = useState({ parent: nav?.parent, sub: nav?.sub });
  const [draft, setDraft] = useState(active);
  const [draftSort, setDraftSort] = useState(sort);
  const [view, setView] = useState<string | null>(null);
  const [priceOpen, setPriceOpen] = useState(true);
  const matched = useProductFilters(products, draft, draftSort, settings).length;
  const group = nav?.items.find(c => c.slug === pick.parent);
  const picked = group?.subs.find(s => s.slug === pick.sub);
  const moved = !!nav && (pick.parent !== nav.parent || pick.sub !== nav.sub);
  const count = moved ? picked?.count ?? 0 : matched;

  const counted = useMemo(() => withFacetCounts(products, fields, draft, settings), [products, fields, draft, settings]);
  const price = counted.find(f => f.type === 'range');
  const rows = counted.filter(f => f.type !== 'range' && f.options?.length).sort((a, b) => rank(a.key) - rank(b.key));
  const field = rows.find(f => f.key === view);
  const dirty = moved || Object.keys(active).length > 0 || sort !== sorts[0].value || Object.keys(draft).length > 0 || draftSort !== sorts[0].value;

  const prices = products.map(p => p.price);
  const low = prices.length ? Math.floor(Math.min(...prices)) : 0;
  const high = prices.length ? Math.ceil(Math.max(...prices)) : 0;
  const bound = (name: 'min' | 'max', fallback: number) =>
    Number(draft.price?.find(v => v.startsWith(name + ':'))?.slice(4) ?? fallback);
  const from = bound('min', low);
  const to = bound('max', high);
  const percent = (n: number) => (high > low ? ((n - low) / (high - low)) * 100 : 0);
  const setPrice = (name: 'min' | 'max', n: number) => {
    if (!price) return;
    const value = name === 'min' ? Math.min(n, to) : Math.max(n, from);
    const isEdge = value === (name === 'min' ? low : high);
    setDraft(toggleFilter(draft, price, name + ':' + (isEdge ? '' : value)));
  };

  const option = (key: string, type: 'radio' | 'checkbox', label: string, checked: boolean, change: () => void, disabled = false) => (
    <Col xs={12} key={key}>
      <label className="filter-drawer-option">
        <input type={type} checked={checked} onChange={change} disabled={disabled} />
        {label}
      </label>
    </Col>
  );

  const heading = view === 'sort' ? 'Sort by' : field ? title(field) : view === 'nav-parent' ? 'Category' : view === 'nav-sub' ? 'Subcategory' : 'Filter';

  return (
    <Offcanvas show onHide={onClose} placement="end" className="filter-drawer" aria-label="Filter">
      <Container fluid className="filter-drawer-head">
        <Row className="align-items-center g-0">
          <Col xs={2}>
            {view && <button type="button" aria-label="Back" onClick={() => setView(null)}><ArrowLeft /></button>}
          </Col>
          <Col xs={8} className="text-center text-uppercase">{heading}</Col>
          <Col xs={2} className="text-end">
            <button type="button" aria-label="Close" onClick={onClose}><X /></button>
          </Col>
        </Row>
      </Container>

      <Offcanvas.Body className="p-0">
        <Container fluid className="filter-drawer-pad">
          <Row className="g-0">
            {!view && price && high > low && (
              <Col xs={12} className="filter-drawer-price">
                <button type="button" className="filter-drawer-row fw-bold" aria-expanded={priceOpen}
                  onClick={() => setPriceOpen(!priceOpen)}>
                  Price range {priceOpen ? <Minus /> : <Plus />}
                </button>
                {priceOpen && <>
                  <div className="d-flex justify-content-between fw-semibold">
                    <span>{from.toFixed(2)} Rs</span><span>{to.toFixed(2)} Rs</span>
                  </div>
                  <div className="filter-drawer-slider">
                    <span style={{ left: percent(from) + '%', right: 100 - percent(to) + '%' }} />
                    <input type="range" aria-label="Minimum price" min={low} max={high} value={from}
                      style={{ zIndex: percent(from) > 50 ? 2 : 1 }}
                      onChange={e => setPrice('min', Number(e.target.value))} />
                    <input type="range" aria-label="Maximum price" min={low} max={high} value={to}
                      style={{ zIndex: 1 }} onChange={e => setPrice('max', Number(e.target.value))} />
                  </div>
                </>}
              </Col>
            )}
            {!view && nav && [['nav-parent', 'Category', group?.name], ['nav-sub', 'Subcategory', picked?.name]].map(([key, label, value]) => (
              <Col xs={12} key={key}>
                <button type="button" className="filter-drawer-row" onClick={() => setView(key!)}>
                  <span>{label}: {value}</span>
                  <ArrowRight />
                </button>
              </Col>
            ))}
            {view === 'nav-parent' && nav?.items.map(c =>
              option(c.slug, 'radio', c.name, pick.parent === c.slug,
                () => setPick({ parent: c.slug, sub: c.slug === nav.parent ? nav.sub : c.subs[0].slug })))}
            {view === 'nav-sub' && group?.subs.map(s =>
              option(s.slug, 'radio', s.name, pick.sub === s.slug, () => setPick({ ...pick, sub: s.slug })))}
            {!view && [{ key: 'sort', label: 'Sort by' }, ...rows.map(f => ({ key: f.key, label: title(f) }))].map(row => (
              <Col xs={12} key={row.key}>
                <button type="button" className="filter-drawer-row" onClick={() => setView(row.key)}>
                  <span>{row.label}{!!draft[row.key]?.length && ` (${draft[row.key].length})`}</span>
                  <ArrowRight />
                </button>
              </Col>
            ))}
            {view === 'sort' && sorts.map(s =>
              option(s.value, 'radio', s.label, draftSort === s.value, () => setDraftSort(s.value), s.disabled))}
            {field?.options?.map(o =>
              option(o.value, 'checkbox', o.label + (o.count != null ? ` (${o.count})` : ''), !!draft[field.key]?.includes(o.value),
                () => setDraft(toggleFilter(draft, field, o.value))))}
          </Row>
        </Container>
      </Offcanvas.Body>

      <Container fluid className="filter-drawer-pad filter-drawer-foot">
        <Row className="g-3">
          <Col xs={6}>
            <button type="button" className="filter-drawer-clear" disabled={!dirty}
              onClick={() => { setDraft({}); setDraftSort(sorts[0].value); setPick({ parent: nav?.parent, sub: nav?.sub }); if (clearApplies) onApply({}, sorts[0].value); }}>Clear</button>
          </Col>
          <Col xs={6}>
            <button type="button" className="filter-drawer-view"
              onClick={() => {
                if (moved) router.push(`/category/${pick.parent}/${pick.sub}`);
                else onApply(draft, draftSort);
                onClose();
              }}>View [{count}]</button>
          </Col>
        </Row>
      </Container>
    </Offcanvas>
  );
}

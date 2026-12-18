import { useMemo } from 'react';
import type { KeyboardEvent } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Col, Container, Nav, Row } from 'react-bootstrap';
import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import SellerCard from '@/components/seller/SellerCard';
import {
  useHomeCatalog,
  useSearchCatalog,
} from '@/components/hooks/useHomeCatalog';
import { searchProducts } from '@/data/allProducts';
import { trending } from '@/lib/merchandising';
import {
  buildCategoryIndex,
  buildSellerIndex,
  filterCategories,
  filterSellers,
} from '@/lib/searchIndex';
import type { CategoryHit } from '@/lib/searchIndex';

const first = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || '';

const TABS = ['all', 'products', 'sellers', 'categories'] as const;
type Tab = (typeof TABS)[number];
const TAB_LABELS: Record<Tab, string> = {
  all: 'All',
  products: 'Products',
  sellers: 'Sellers',
  categories: 'Categories',
};

function CategoryCards({ items }: { items: CategoryHit[] }) {
  return (
    <Row className="g-3">
      {items.map((item) => (
        <Col key={item.href} xs={12} sm={6} lg={4} xl={3}>
          <Link
            href={item.href}
            className="product-card search-category-card p-3 h-100"
          >
            <strong>{item.label}</strong>
            {item.parentLabel && <span>in {item.parentLabel}</span>}
          </Link>
        </Col>
      ))}
    </Row>
  );
}

export default function SearchPage() {
  const router = useRouter();
  const { query } = router;
  const { loading, error, settings } = useHomeCatalog();
  const catalog = useSearchCatalog();
  const q = first(query.q);
  const category = first(query.category);
  const seller = first(query.seller);
  const popular = query.collection === 'trending';

  const products = useMemo(() => {
    const matches = searchProducts(q, category, catalog);
    const filtered = seller
      ? matches.filter((p) => p.sellerId === seller)
      : matches;
    return popular ? trending(filtered) : filtered;
  }, [q, category, seller, popular, catalog]);

  // The seller and category indexes depend only on the catalog; each keystroke/query only filters them.
  const sellerIndex = useMemo(() => buildSellerIndex(catalog), [catalog]);
  const categoryIndex = useMemo(() => buildCategoryIndex(catalog), [catalog]);

  // Pages that are already scoped (?seller, ?category, ?collection=trending) or have no query stay products only.
  const showTabs = !!q && !seller && !category && !popular;

  const sellers = useMemo(
    () => (showTabs ? filterSellers(sellerIndex, q) : []),
    [showTabs, sellerIndex, q],
  );
  const categories = useMemo(
    () => (showTabs ? filterCategories(categoryIndex, q) : []),
    [showTabs, categoryIndex, q],
  );

  const requested = first(query.tab);
  const tab: Tab =
    showTabs && TABS.some((item) => item === requested)
      ? (requested as Tab)
      : 'all';

  const counts: Record<Tab, number> = {
    all: products.length + sellers.length + categories.length,
    products: products.length,
    sellers: sellers.length,
    categories: categories.length,
  };

  const heading = popular
    ? settings?.sections?.trending?.title || 'Trending products'
    : settings?.sellers?.find((store) => store.id === seller)?.name ||
      'Products';

  const title =
    (q ? 'Results for “' + q + '”' : heading) +
    (category ? ' in ' + category.replaceAll('-', ' ') : '');

  // Shallow replace keeps q, category, seller, collection and the filter params; only ?tab changes.
  const switchTab = (next: Tab) => {
    const rest = { ...router.query };
    delete rest.tab;
    router.replace(
      {
        pathname: router.pathname,
        query: next === 'all' ? rest : { ...rest, tab: next },
      },
      undefined,
      { shallow: true, scroll: false },
    );
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step =
      event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step && event.key !== 'Home' && event.key !== 'End') return;

    event.preventDefault();
    const next =
      event.key === 'Home'
        ? TABS[0]
        : event.key === 'End'
          ? TABS[TABS.length - 1]
          : TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length];

    switchTab(next);
    document.getElementById('search-tab-' + next)?.focus();
  };

  const productList = (heading: string, asH2: boolean) => (
    <ProductListingLayout
      key={JSON.stringify([q, category, seller, popular])}
      home
      title={heading}
      products={products}
      titleAs={asH2 ? 'h2' : undefined}
    />
  );

  const sellerGrid = (items: typeof sellers) => (
    <Row className="g-3">
      {items.map((item) => (
        <Col key={item.id ?? item.name} xs={12} md={6} lg={4}>
          <SellerCard seller={item} variant="detailed" />
        </Col>
      ))}
    </Row>
  );

  const viewAll = (target: Tab, label: string) => (
    <button
      type="button"
      className="search-view-all"
      onClick={() => switchTab(target)}
    >
      {label}
    </button>
  );

  let body;
  if (loading) {
    body = <p role="status">Loading products…</p>;
  } else if (error) {
    body = (
      <p role="alert">
        Could not load the full catalog. Please refresh to try again.
      </p>
    );
  } else if (!showTabs) {
    body = productList(title, false);
  } else {
    body = (
      <>
        <h1 className="product-listing-title">{title}</h1>
        <p className="visually-hidden" role="status">
          {products.length} products, {sellers.length} sellers and{' '}
          {categories.length} categories found
        </p>

        <Nav
          variant="tabs"
          className="search-tabs flex-nowrap"
          role="tablist"
          aria-label="Search result types"
          onKeyDown={onTabKeyDown}
        >
          {TABS.map((item) => (
            <Nav.Item key={item}>
              <Nav.Link
                as="button"
                type="button"
                id={'search-tab-' + item}
                role="tab"
                aria-selected={tab === item}
                aria-controls="search-tabpanel"
                tabIndex={tab === item ? 0 : -1}
                active={tab === item}
                onClick={() => switchTab(item)}
              >
                {TAB_LABELS[item]}{' '}
                <span className="search-tab-count">({counts[item]})</span>
              </Nav.Link>
            </Nav.Item>
          ))}
        </Nav>

        <div
          id="search-tabpanel"
          role="tabpanel"
          aria-labelledby={'search-tab-' + tab}
          tabIndex={0}
          className="search-tabpanel"
        >
          {tab === 'all' && (
            <>
              {categories.length > 0 && (
                <section
                  className="search-section"
                  aria-labelledby="search-categories-heading"
                >
                  <div className="search-section-head">
                    <h2 id="search-categories-heading" className="h5">
                      Categories
                    </h2>
                    {categories.length > 4 &&
                      viewAll(
                        'categories',
                        'View all categories (' + categories.length + ')',
                      )}
                  </div>
                  <CategoryCards items={categories.slice(0, 4)} />
                </section>
              )}

              {sellers.length > 0 && (
                <section
                  className="search-section"
                  aria-labelledby="search-sellers-heading"
                >
                  <div className="search-section-head">
                    <h2 id="search-sellers-heading" className="h5">
                      Sellers
                    </h2>
                    {sellers.length > 4 &&
                      viewAll(
                        'sellers',
                        'View all sellers (' + sellers.length + ')',
                      )}
                  </div>
                  {sellerGrid(sellers.slice(0, 4))}
                </section>
              )}

              {productList('Products', true)}
            </>
          )}

          {tab === 'products' && productList('Products', true)}

          {tab === 'sellers' &&
            (sellers.length ? (
              sellerGrid(sellers)
            ) : (
              <p className="product-grid-empty">
                No sellers match “{q}”. Try a seller name or location.
              </p>
            ))}

          {tab === 'categories' &&
            (categories.length ? (
              <CategoryCards items={categories} />
            ) : (
              <p className="product-grid-empty">No categories match “{q}”.</p>
            ))}
        </div>
      </>
    );
  }

  return (
    <Container className="category-page">
      <Head>
        <title>{(q ? 'Results for “' + q + '”' : 'Search') + ' | Simcocart'}</title>
      </Head>

      <nav className="category-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <span>Search</span>
      </nav>

      {body}
    </Container>
  );
}
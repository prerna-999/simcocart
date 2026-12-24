import React, { useState } from 'react';
import { GetStaticPaths, GetStaticProps } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';
import { ChevronDown, Heart } from 'lucide-react';
import ProductModules from '@/components/comman/ProductCard/ProductModules';
import SizeChart from '@/components/comman/ProductCard/SizeChart';
import { getVariantGroups } from '@/data/productOptions';
import { saveBuyNow } from '@/lib/buyNow';
import YouMayAlsoLike from '@/components/comman/ProductCard/Like';
import DeliveryCheck from '@/components/comman/ProductCard/DeliveryCheck';
import { useWishlist, toggleWishlist } from '@/components/hooks/useWishlist';
import { useCart, useUser } from '@/components/hooks/useHeaderState';
import { useReviews } from '@/components/hooks/useReviews';
import {
  useHomeCatalog,
  useSearchCatalog,
} from '@/components/hooks/useHomeCatalog';
import type { Product } from '@/components/hooks/useProductFilters';
import { getDemoDetails, kindOf } from '@/data/productDetailDemo';
import { allProducts, getProductBySlug } from '@/data/allProducts';
import { categoryProducts } from '@/data/categoryCatalog';
import { canAdd, changeCart, getSearchUrl } from '@/lib/Header';
import { getSeller, sellerHref } from '@/lib/sellers';
import {
  combineSellerRating,
  sameAuthor,
  summarizeReviews,
} from '@/lib/reviews';
import StarRating from '@/components/reviews/StarRating';
import ReviewList from '@/components/reviews/ReviewList';
import ReviewForm from '@/components/reviews/ReviewForm';
import SellerReviewsCard from '@/components/reviews/SellerReviewsCard';

// Optional fields the dashboard/API can send for any category.
type DetailProduct = Product & {
  description?: string;
  images?: string[];
  highlights?: string[];
  variants?: { label: string; options: string[] }[];
  specifications?: { label: string; value: string }[];
  deliveryOptions?: string[];
  sellerRating?: number;
  colors?: { name: string; images: string[]; filter?: string }[];
  offers?: { title: string; text: string; count?: number }[];
  services?: string[];
  demoDelivery?: boolean;
  details?: { title: string; rows: { label: string; value: string }[] }[];
  ratingBreakdown?: number[]; // percentages, 5 star to 1 star
  reviews?: { name: string; rating: number; comment: string }[];
};

const specificationKeys: [string, string][] = [
  ['brand', 'Brand'],
  ['ram', 'RAM'],
  ['storage', 'Storage'],
  ['color', 'Color'],
  ['size', 'Size'],
  ['fabric', 'Fabric'],
  ['fitShape', 'Fit'],
  ['gender', 'Gender'],
  ['kurtaFabric', 'Kurta fabric'],
  ['dupattaColor', 'Dupatta color'],
  ['bottomStyle', 'Bottom style'],
  ['bottomLength', 'Bottom length'],
  ['waistRise', 'Waist rise'],
  ['border', 'Border'],
  ['dialShape', 'Dial shape'],
  ['bodyMaterial', 'Body material'],
  ['usedFor', 'Used for'],
  ['combo', 'Combo'],
];

const list = <T,>(value?: T[]) => (Array.isArray(value) ? value : []);

function SpecificationRows({
  rows,
}: {
  rows: { label: string; value: string }[];
}) {
  return (
    <>
      {rows.map(({ label, value }) => (
        <div key={label} className="product-detail-specification-row">
          <strong>{label}</strong>
          <span>{value}</span>
        </div>
      ))}
    </>
  );
}

function ProductView({ product }: { product: DetailProduct }) {
  const {
    slug,
    title,
    category,
    price,
    rating,
    reviewCount,
    sellerName,
    description,
    imageUrl,
  } = product;
  const router = useRouter();
  const catalog = useHomeCatalog();
  const quantity = useCart().reduce(
    (sum, line) => (line.product.slug === slug ? sum + line.qty : sum),
    0,
  );
  const [addedOptions, setAddedOptions] = useState<string | null>(null);
  const remote =
    !getProductBySlug(slug) ||
    (!!process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim() &&
      catalog.products.some((item) => item.slug === slug));
  const groups = getVariantGroups(product, !remote);
  const [selected, setSelected] = useState<Record<string, string>>(() => {
    const own = [product.color, product.ram, product.storage].map((v) =>
      String(v).replace(/(\d)GB/, '$1 GB'),
    );
    return Object.fromEntries(
      groups.flatMap((g) => {
        const match =
          g.options.find((o) => own.includes(o.value)) ??
          (g.options.length === 1 ? g.options[0] : undefined);
        return match && match.stock !== 0 ? [[g.label, match.value]] : [];
      }),
    );
  });
  const [error, setError] = useState('');
  const shownColor = list(product.colors).find(
    (item) => item.name === selected.Colour,
  );
  const gallery = list(shownColor?.images).length
    ? list(shownColor?.images)
    : list(product.images);

  const demoImages = [
    '/assets/img/all-images/home/categories1.avif',
    '/assets/img/all-images/home/categories2.avif',
    '/assets/img/all-images/home/categories3.avif',
    '/assets/img/all-images/home/combo1.webp',
  ];
  const images =
    gallery.length > 1
      ? gallery
      : ([...new Set([imageUrl, ...demoImages].filter(Boolean))] as string[]);
  const [activeImage, setActiveImage] = useState(0);
  const mainImage = images[activeImage] ?? images[0];
  const [amount, setAmount] = useState(1);
  const wished = useWishlist().some((item) => item.slug === slug);
  const chosen = groups.flatMap((g) =>
    g.options.filter((o) => o.value === selected[g.label]),
  );
  const missing = groups.filter((g) => !selected[g.label]).map((g) => g.label);
  const extra = chosen.reduce((sum, o) => sum + (o.price ?? 0), 0);
  const unitPrice = price + extra;
  const stocks = chosen.flatMap((o) =>
    o.stock === undefined ? [] : [o.stock],
  );
  const variantStock = stocks.length ? Math.min(...stocks) : undefined;
  const inStock =
    canAdd(product, quantity, amount) &&
    (variantStock === undefined || amount <= variantStock);
  const options = groups
    .map((g) => g.label + ': ' + selected[g.label])
    .join(', ');
  const kind = kindOf(product);
  const added = addedOptions === options;

  // Reviews: demo data + buyer reviews. The summary only changes once buyer reviews exist.
  const user = useUser();
  const [formOpen, setFormOpen] = useState(false);
  const { reviews, buyerReviews } = useReviews(
    'product',
    slug,
    list(product.reviews),
  );
  const sellerReviews = useReviews(
    'seller',
    product.sellerId ?? '',
  ).buyerReviews;
  const summary = summarizeReviews(
    {
      rating,
      count: reviewCount,
      breakdown: list(product.ratingBreakdown),
    },
    buyerReviews,
  );
  // Same base rating and product list as the storefront, so both pages agree.
  const searchCatalog = useSearchCatalog();
  const sellerId = product.sellerId;
  const store = catalog.settings?.sellers?.find((item) => item.id === sellerId);
  const sellerBase = sellerId
    ? getSeller(searchCatalog, sellerId, store)?.rating
    : undefined;
  const sellerRating = combineSellerRating(
    sellerBase ?? product.sellerRating,
    sellerReviews,
  );
  const sellerSlugs = [
    slug,
    ...searchCatalog
      .filter((item) => sellerId && item.sellerId === sellerId)
      .map((item) => item.slug),
  ];
  const myReview = user
    ? buyerReviews.find((review) => sameAuthor(review.author, user))
    : undefined;

  const mrp =
    product.mrp ??
    (product.discountPercent && product.discountPercent < 100
      ? Math.round(price / (1 - product.discountPercent / 100))
      : undefined);
  const specifications = list(product.specifications).length
    ? list(product.specifications)
    : specificationKeys.flatMap(([key, label]) =>
        product[key] ? [{ label, value: String(product[key]) }] : [],
      );

  const unitMrp = mrp === undefined ? undefined : mrp + extra;
  const override = {
    price: unitPrice,
    mrp: unitMrp,
    imageUrl: chosen.find((o) => o.image)?.image ?? imageUrl,
    variantStock,
  };
  const validate = () => {
    setError(missing.length ? 'Please select ' + missing.join(', ') + '.' : '');
    return !missing.length && inStock;
  };
  const addToCart = () => {
    if (!validate()) return;
    changeCart(slug, amount, remote ? product : undefined, options, override);
    setAddedOptions(options);
  };
  const buyNow = () => {
    if (!validate()) return;
    if (
      saveBuyNow({
        slug,
        qty: amount,
        options,
        override,
        snapshot: remote ? product : undefined,
      })
    )
      void router.push('/checkout?buyNow=1');
    else setError('Please enable browser storage to use Buy Now.');
  };
  return (
    <div className="product-detail-page">
      <Container>
        <div className="product-detail-breadcrumb">
          <Link href="/">Home</Link> /{' '}
          <Link href={getSearchUrl('', category) || '/search'}>{category}</Link>{' '}
          / <span className="active">{title}</span>
        </div>

        <div className="product-detail-tablet-grid">
          <div className="product-detail-layout product-detail-marketplace-layout">
            <div className="product-detail-gallery-column">
              <div className="product-detail-thumbnail-column">
                {images.map((image, index) => (
                  <button
                    key={image + index}
                    type="button"
                    className="product-detail-thumbnail-button"
                    aria-label={'Show image ' + (index + 1)}
                    aria-pressed={index === activeImage}
                    onMouseEnter={() => setActiveImage(index)}
                    onClick={() => setActiveImage(index)}
                  >
                    <img src={image} alt="" />
                  </button>
                ))}
              </div>
              <div className="product-detail-main-image-box">
                {mainImage ? (
                  <img
                    src={mainImage}
                    alt={title + (shownColor ? ' - ' + shownColor.name : '')}
                  />
                ) : (
                  <div className="product-detail-image-placeholder" />
                )}
                <button
                  type="button"
                  className="product-image-wish"
                  aria-pressed={wished}
                  aria-label={
                    wished ? 'Remove from Wish List' : 'Add to Wish List'
                  }
                  onClick={() => toggleWishlist(product)}
                >
                  <Heart
                    size={20}
                    fill={wished ? 'currentColor' : 'none'}
                    aria-hidden
                  />
                </button>
              </div>
            </div>

            <div className="product-detail-info">
              <span className="product-detail-category">{category}</span>
              <h1 className="product-detail-title">{title}</h1>
              <div className="product-detail-rating-row">
                <span className="product-detail-rating-badge">
                  {summary.average} ★
                </span>
                {summary.count !== undefined && (
                  <span className="product-detail-review-count">
                    ({summary.count.toLocaleString('en-IN')} ratings)
                  </span>
                )}
              </div>
              <div className="product-detail-price-block">
                <span className="product-detail-price">
                  ₹{unitPrice.toLocaleString('en-IN')}
                </span>
                {unitMrp !== undefined && unitMrp > unitPrice && (
                  <>
                    <span className="product-detail-mrp">
                      ₹{unitMrp.toLocaleString('en-IN')}
                    </span>
                    <span className="product-detail-discount">
                      {Math.round((1 - unitPrice / unitMrp) * 100)}% off
                    </span>
                  </>
                )}
              </div>
              <p>Inclusive of all taxes</p>
              <ProductModules />

              {groups.map((g) => (
                <div key={g.label} className="product-detail-variant-group">
                  <strong>{g.label}:</strong>
                  {(kind === 'clothing' || kind === 'footwear') &&
                    /^(Size|Age)/.test(g.label) && (
                      <SizeChart
                        type={g.label === 'Age Group' ? 'kids' : kind}
                        selected={selected[g.label]}
                      />
                    )}
                  {g.options.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      className="product-detail-variant-button"
                      disabled={o.stock === 0}
                      aria-pressed={selected[g.label] === o.value}
                      onClick={() => {
                        setSelected((current) => ({
                          ...current,
                          [g.label]: o.value,
                        }));
                        setActiveImage(0);
                        setAddedOptions(null);
                        setError('');
                      }}
                    >
                      {o.swatch && (
                        <span
                          className="card-options-swatch"
                          style={{ background: o.swatch }}
                        />
                      )}
                      {o.value}
                    </button>
                  ))}
                </div>
              ))}
              <p className="product-detail-keep-banner">
                ✓ Customers usually keep this item.
              </p>

              {specifications.length > 0 && (
                <details className="product-detail-accordion" open>
                  <summary>
                    Top highlights
                    <ChevronDown size={20} aria-hidden />
                  </summary>
                  <SpecificationRows rows={specifications} />
                </details>
              )}

              {list(product.details).map((section) => (
                <details
                  key={section.title}
                  className="product-detail-accordion"
                >
                  <summary>
                    {section.title}
                    <ChevronDown size={20} aria-hidden />
                  </summary>
                  <SpecificationRows rows={list(section.rows)} />
                </details>
              ))}
            </div>

            <aside className="product-detail-buy-box">
              <span className="product-detail-price">
                ₹{unitPrice.toLocaleString('en-IN')}
              </span>
              <DeliveryCheck
                sellerPincode={product.sellerPincode}
                minutes={product.delivery?.minutes}
              />
              {list(product.deliveryOptions).map((option) => (
                <span key={option}>{option}</span>
              ))}
              <strong className="product-detail-stock-text">
                {canAdd(product, quantity) ? 'In stock' : 'Out of stock'}
              </strong>
              <label className="product-detail-quantity-label">
                Quantity:
                <select
                  value={amount}
                  onChange={(event) => {
                    setAmount(Number(event.target.value));
                    setAddedOptions(null);
                  }}
                >
                  {[1, 2, 3, 4, 5].map((number) => (
                    <option key={number} value={number}>
                      {number}
                    </option>
                  ))}
                </select>
              </label>

              {added ? (
                <Link
                  href="/cart"
                  className="product-detail-pill-button product-detail-cart-pill"
                >
                  View Cart
                </Link>
              ) : (
                <button
                  type="button"
                  className="product-detail-pill-button product-detail-cart-pill"
                  disabled={!inStock}
                  onClick={addToCart}
                >
                  Add to Cart
                </button>
              )}

              <button
                type="button"
                className="product-detail-pill-button product-detail-buy-pill"
                disabled={!inStock}
                onClick={buyNow}
              >
                Buy Now
              </button>

              {error && (
                <p className="text-danger" role="alert">
                  {error}
                </p>
              )}
              <dl className="product-detail-seller-list">
                <dt>Ships from</dt>
                <dd>Simcocart</dd>
                {sellerName && (
                  <>
                    <dt>Sold by</dt>
                    <dd>
                      {product.sellerId ? (
                        <Link
                          href={sellerHref(product.sellerId)}
                          aria-label={'View all products from ' + sellerName}
                        >
                          {sellerName}
                        </Link>
                      ) : (
                        sellerName
                      )}
                      {sellerRating !== undefined &&
                        ' (' + sellerRating + ' ★)'}
                    </dd>
                  </>
                )}
                <dt>Payment</dt>
                <dd>Secure transaction</dd>
                <dt>Gift options</dt>
                <dd>Available at checkout</dd>
              </dl>
            </aside>
          </div>

          {(list(product.highlights).length > 0 || description) && (
            <section className="product-detail-about-section">
              <h2>About this item</h2>
              {description && <p>{description}</p>}
              <ul className="product-detail-about-list">
                {list(product.highlights).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <section className="product-detail-review-section" id="reviews">
          <h2>Customer reviews</h2>
          <div className="product-detail-review-layout">
            <div className="product-detail-review-summary">
              <strong className="product-detail-review-score">
                {summary.average}
              </strong>
              <StarRating value={summary.average} />
              {summary.count !== undefined && (
                <span>{summary.count.toLocaleString('en-IN')} ratings</span>
              )}
              {summary.breakdown.map((percent, index) => (
                <div key={index} className="product-detail-rating-bar-row">
                  <span>{5 - index} ★</span>
                  <div className="product-detail-rating-bar-track">
                    <div
                      className="product-detail-rating-bar-fill"
                      style={{ width: percent + '%' }}
                    />
                  </div>
                  <span>{percent}%</span>
                </div>
              ))}
              <button
                type="button"
                className="product-detail-review-action"
                aria-expanded={formOpen}
                onClick={() => setFormOpen((open) => !open)}
              >
                {myReview ? 'Update your review' : 'Write a review'}
              </button>
            </div>

            <div className="product-detail-review-main">
              {formOpen && (
                <ReviewForm
                  autoFocus
                  targetType="product"
                  targetId={slug}
                  existing={myReview}
                  verifyProductSlug={slug}
                  onCancel={() => setFormOpen(false)}
                />
              )}
              <ReviewList reviews={reviews} verifyProductSlug={slug} />
            </div>
          </div>
        </section>

        {sellerName && (
          <SellerReviewsCard
            sellerId={product.sellerId}
            sellerName={sellerName}
            rating={sellerRating}
            reviews={sellerReviews}
            city={product.sellerCity}
            area={product.sellerArea}
            verifySlugs={sellerSlugs}
          />
        )}

        <YouMayAlsoLike currentProduct={product} />
      </Container>
    </div>
  );
}

export default function ProductDetailPage({ product }: { product: Product }) {
  const detail = { ...getDemoDetails(product), ...product } as DetailProduct;
  return <ProductView key={product.slug} product={detail} />;
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: [...allProducts, ...categoryProducts]
    .filter((p) => !!p.slug)
    .map((p) => ({ params: { slug: p.slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps = async (context) => {
  const product = getProductBySlug(context.params?.slug as string);
  return product ? { props: { product } } : { notFound: true };
};
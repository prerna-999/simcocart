import React, { useEffect, useState } from 'react';
import { GetStaticPaths, GetStaticProps } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';
import { ChevronDown, Heart, MapPin } from 'lucide-react';
import ProductModules, {
  SizeChartLink,
} from '@/components/comman/ProductCard/ProductModules';
import { getOptionGroups } from '@/components/comman/ProductCard/OptionsModal';
import YouMayAlsoLike from '@/components/comman/ProductCard/Like';
import { useDelivery } from '@/components/hooks/useDelivery';
import { useWishlist, toggleWishlist } from '@/components/hooks/useWishlist';
import { useCart, useUser } from '@/components/hooks/useHeaderState';
import { useReviews } from '@/components/hooks/useReviews';
import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import type { Product } from '@/components/hooks/useProductFilters';
import { getDemoDetails } from '@/data/productDetailDemo';
import { allProducts, getProductBySlug } from '@/data/allProducts';
import { categoryProducts } from '@/data/categoryCatalog';
import { canAdd, changeCart, getSearchUrl } from '@/lib/Header';
import { sellerHref } from '@/lib/sellers';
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

function DemoDelivery() {
  const [now, setNow] = useState<Date>();
  useEffect(() => setNow(new Date()), []);
  if (!now) return null;

  const day = (offset: number) =>
    new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
    ).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  const minutes = 24 * 60 - (now.getHours() * 60 + now.getMinutes());

  return (
    <>
      <p>
        FREE delivery <strong>{day(2)}</strong>.
      </p>
      <p>
        Or fastest delivery <strong>{day(1)}</strong>. Order within{' '}
        <span className="product-detail-countdown-text">
          {Math.floor(minutes / 60)} hrs {minutes % 60} mins
        </span>
        .
      </p>
    </>
  );
}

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
  const delivery = useDelivery();
  const catalog = useHomeCatalog();
  const quantity = useCart().reduce(
    (sum, line) => (line.product.slug === slug ? sum + line.qty : sum),
    0,
  );
  const [addedOptions, setAddedOptions] = useState<string | null>(null);
  const colors = list(product.colors);
  const [color, setColor] = useState(0);
  const [hoverColor, setHoverColor] = useState<number | null>(null);
  const shownColor = colors[hoverColor ?? color];
  const gallery = list(shownColor?.images).length
    ? list(shownColor?.images)
    : list(product.images);
  const images = gallery.length ? gallery : imageUrl ? [imageUrl] : [];
  const [activeImage, setActiveImage] = useState(0);
  const mainImage = images[activeImage] ?? images[0];
  const [amount, setAmount] = useState(1);
  const wished = useWishlist().some((item) => item.slug === slug);
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      list(product.variants)
        .filter((group) => list(group.options).length)
        .map((group) => [group.label, group.options[0]]),
    ),
  );
  const picked: Record<string, string> = {
    ...selected,
    ...(colors[color] ? { Colour: colors[color].name } : {}),
  };
  const groups = getOptionGroups(product);
  const ready = groups.every((group) =>
    group.options.includes(picked[group.label]),
  );
  const options = groups
    .map((group) => group.label + ': ' + picked[group.label])
    .join(', ');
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
  const sellerRating = combineSellerRating(product.sellerRating, sellerReviews);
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

  const addToCart = () => {
    if (!ready || !canAdd(product, quantity, amount)) return;
    const remote =
      !getProductBySlug(slug) ||
      (!!process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim() &&
        catalog.products.some((item) => item.slug === slug));
    changeCart(slug, amount, remote ? product : undefined, options);
    setAddedOptions(options);
  };

  const buyNow = () => {
    if (!added) {
      if (!ready || !canAdd(product, quantity, amount)) return;
      addToCart();
    }
    router.push('/cart');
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
                    <img
                      src={image}
                      alt=""
                      style={{ filter: shownColor?.filter }}
                    />
                  </button>
                ))}
              </div>
              <div className="product-detail-main-image-box">
                {mainImage ? (
                  <img
                    src={mainImage}
                    style={{ filter: shownColor?.filter }}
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
                  ₹{price.toLocaleString('en-IN')}
                </span>
                {mrp !== undefined && mrp > price && (
                  <>
                    <span className="product-detail-mrp">
                      ₹{mrp.toLocaleString('en-IN')}
                    </span>
                    <span className="product-detail-discount">
                      {Math.round((1 - price / mrp) * 100)}% off
                    </span>
                  </>
                )}
              </div>
              <p>Inclusive of all taxes</p>
              <ProductModules />

              {colors.length > 0 && (
                <div>
                  <p>
                    Colour: <strong>{shownColor?.name}</strong>
                  </p>
                  <div
                    className="product-detail-color-row"
                    onMouseLeave={() => setHoverColor(null)}
                  >
                    {colors.map((item, index) => (
                      <button
                        key={item.name}
                        type="button"
                        className="product-detail-color-button"
                        aria-label={item.name}
                        aria-pressed={index === color}
                        onMouseEnter={() => {
                          setHoverColor(index);
                          setActiveImage(0);
                        }}
                        onFocus={() => {
                          setHoverColor(index);
                          setActiveImage(0);
                        }}
                        onBlur={() => setHoverColor(null)}
                        onClick={() => {
                          setColor(index);
                          setHoverColor(null);
                          setActiveImage(0);
                        }}
                      >
                        <img
                          src={list(item.images)[0] ?? imageUrl}
                          alt=""
                          style={{ filter: item.filter }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {list(product.variants).map(({ label, options }) => (
                <div key={label} className="product-detail-variant-group">
                  <strong>{label}:</strong>
                  {list(options).map((option) => (
                    <button
                      key={option}
                      type="button"
                      className="product-detail-variant-button"
                      aria-pressed={selected[label] === option}
                      onClick={() =>
                        setSelected((current) => ({
                          ...current,
                          [label]: option,
                        }))
                      }
                    >
                      {option}
                    </button>
                  ))}
                  {label === 'Size' && <SizeChartLink />}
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
                ₹{price.toLocaleString('en-IN')}
              </span>
              {product.demoDelivery && <DemoDelivery />}
              <div className="product-detail-location-row" aria-live="polite">
                <MapPin size={18} aria-hidden />
                <span>
                  {delivery.label} {delivery.location}
                </span>
              </div>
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
                  disabled={!ready || !canAdd(product, quantity, amount)}
                  onClick={addToCart}
                >
                  Add to Cart
                </button>
              )}

              <button
                type="button"
                className="product-detail-pill-button product-detail-buy-pill"
                disabled={
                  !added && (!ready || !canAdd(product, quantity, amount))
                }
                onClick={buyNow}
              >
                Buy Now
              </button>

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
              <ReviewList reviews={reviews} />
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
            verifyProductSlug={slug}
          />
        )}

        <YouMayAlsoLike currentProduct={product} allProducts={allProducts} />
      </Container>
    </div>
  );
}

// key resets selected image and variants when the product changes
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
import React, { useEffect, useRef, useState } from 'react';
import { GetStaticPaths, GetStaticProps } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';
import { BadgePercent, ChevronDown, ChevronRight, Lock, MapPin, PackageCheck, RotateCcw, ShieldCheck, Trophy, Truck } from 'lucide-react';
import OptionsModal, { getOptionGroups } from '@/components/comman/ProductCard/OptionsModal';
import YouMayAlsoLike from '@/components/comman/ProductCard/Like';
import { useDelivery } from '@/components/hooks/useDelivery';
import { useCart } from '@/components/hooks/useHeaderState';
import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import type { Product } from '@/components/hooks/useProductFilters';
import { getDemoDetails } from '@/data/productDetailDemo';
import { allProducts, getProductBySlug } from '@/data/allProducts';
import { canAdd, changeCart, getSearchUrl } from '@/lib/Header';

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
  ['brand', 'Brand'], ['ram', 'RAM'], ['storage', 'Storage'], ['color', 'Color'], ['size', 'Size'],
  ['fabric', 'Fabric'], ['fitShape', 'Fit'], ['gender', 'Gender'], ['kurtaFabric', 'Kurta fabric'],
  ['dupattaColor', 'Dupatta color'], ['bottomStyle', 'Bottom style'], ['bottomLength', 'Bottom length'],
  ['waistRise', 'Waist rise'], ['border', 'Border'], ['dialShape', 'Dial shape'],
  ['bodyMaterial', 'Body material'], ['usedFor', 'Used for'], ['combo', 'Combo'],
];

const list = <T,>(value?: T[]) => (Array.isArray(value) ? value : []);

const serviceIcons: [string, typeof Truck][] = [
  ['return', RotateCcw], ['free', Truck], ['brand', Trophy], ['deliver', PackageCheck], ['secure', Lock],
];

function slideNext(node: HTMLDivElement | null) {
  if (!node) return;
  const atEnd = node.scrollLeft + node.clientWidth >= node.scrollWidth - 4;
  node.scrollTo({ left: atEnd ? 0 : node.scrollLeft + 170, behavior: 'smooth' });
}

function ServiceRow({ services }: { services: string[] }) {
  const track = useRef<HTMLDivElement>(null);
  if (!services.length) return null;
  return (
    <div className="product-detail-service-slider">
      <div className="product-detail-service-track" ref={track}>
        {services.map(service => {
          const Icon = serviceIcons.find(([key]) => service.toLowerCase().includes(key))?.[1] ?? ShieldCheck;
          return (
            <div key={service} className="product-detail-service-item">
              <span className="product-detail-service-icon"><Icon size={22} strokeWidth={1.5} aria-hidden /></span>
              {service}
            </div>
          );
        })}
      </div>
      <button type="button" className="product-detail-service-arrow" aria-label="Next" onClick={() => slideNext(track.current)}>
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

function OfferSlider({ offers }: { offers: { title: string; text: string; count?: number }[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState('');
  if (!offers.length) return null;
  return (
    <div className="product-detail-offer-section">
      <div className="product-detail-offer-heading"><BadgePercent size={24} aria-hidden /> Offers</div>
      <div className="product-detail-offer-slider">
        <div className="product-detail-offer-track" ref={track}>
          {offers.map(({ title, text, count = 1 }) => (
            <div key={title} className="product-detail-offer-card">
              <strong>{title}</strong>
              <span className={open === title ? undefined : 'product-detail-offer-clamp'}>{text}</span>
              <button type="button" className="product-detail-offer-link" aria-expanded={open === title}
                onClick={() => setOpen(open === title ? '' : title)}>
                {count} {count === 1 ? 'offer' : 'offers'} <ChevronRight size={14} aria-hidden />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="product-detail-offer-arrow product-detail-offer-next" aria-label="Next offers" onClick={() => slideNext(track.current)}>
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}

function DemoDelivery() {
  const [now, setNow] = useState<Date>();
  useEffect(() => setNow(new Date()), []);
  if (!now) return null;
  const day = (offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    .toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const minutes = 24 * 60 - (now.getHours() * 60 + now.getMinutes());
  return (
    <>
      <p>FREE delivery <strong>{day(2)}</strong>.</p>
      <p>Or fastest delivery <strong>{day(1)}</strong>. Order within{' '}
        <span className="product-detail-countdown-text">{Math.floor(minutes / 60)} hrs {minutes % 60} mins</span>.</p>
    </>
  );
}

function Stars({ value }: { value: number }) {
  const filled = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span className="product-detail-review-stars" role="img" aria-label={value + ' out of 5 stars'}>
      {'★'.repeat(filled)}{'☆'.repeat(5 - filled)}
    </span>
  );
}

function SpecificationRows({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <>
      {rows.map(({ label, value }) => (
        <div key={label} className="product-detail-specification-row">
          <strong>{label}</strong><span>{value}</span>
        </div>
      ))}
    </>
  );
}

function ProductView({ product }: { product: DetailProduct }) {
  const { slug, title, category, price, rating, reviewCount, sellerName, description, imageUrl } = product;
  const router = useRouter();
  const delivery = useDelivery();
  const catalog = useHomeCatalog();
  const quantity = useCart().reduce((sum, line) => line.product.slug === slug ? sum + line.qty : sum, 0);
  const [added, setAdded] = useState(false);
  const [popup, setPopup] = useState<'cart' | 'buy' | null>(null);
  const colors = list(product.colors);
  const [color, setColor] = useState(0);
  const [hoverColor, setHoverColor] = useState<number | null>(null);
  const shownColor = colors[hoverColor ?? color];
  const gallery = list(shownColor?.images).length ? list(shownColor?.images) : list(product.images);
  const images = gallery.length ? gallery : imageUrl ? [imageUrl] : [];
  const [activeImage, setActiveImage] = useState(0);
  const mainImage = images[activeImage] ?? images[0];
  const [amount, setAmount] = useState(1);
  const [wished, setWished] = useState(false);
  useEffect(() => {
    try { setWished(localStorage.getItem('simcocart_wish_' + slug) === '1'); } catch {}
  }, [slug]);
  const toggleWish = () => {
    setWished(!wished);
    try { localStorage.setItem('simcocart_wish_' + slug, wished ? '0' : '1'); } catch {}
  };
  const [selected, setSelected] = useState<Record<string, string>>({});

  const mrp = product.mrp ?? (product.discountPercent && product.discountPercent < 100
    ? Math.round(price / (1 - product.discountPercent / 100)) : undefined);
  const specifications = list(product.specifications).length
    ? list(product.specifications)
    : specificationKeys.flatMap(([key, label]) =>
        product[key] ? [{ label, value: String(product[key]) }] : []);

  const addToCart = (options = '') => {
    const remote = !!process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim() && catalog.products.some(item => item.slug === slug);
    changeCart(slug, amount, remote ? catalog.products.find(item => item.slug === slug) : undefined, options);
    setAdded(true);
  };
  const hasOptions = getOptionGroups(product).length > 0;
  const buyNow = () => {
    if (!added && hasOptions) return setPopup('buy');
    if (!added) addToCart();
    router.push('/cart');
  };
  const confirmOptions = (options: string) => {
    addToCart(options);
    if (popup === 'buy') router.push('/cart');
    setPopup(null);
  };
  // start the popup with what is already picked on the page
  const picked = { ...selected, ...(colors[color] ? { Colour: colors[color].name } : {}) };

  return (
    <div className="product-detail-page">
      <Container>
        <div className="product-detail-breadcrumb">
          <Link href="/">Home</Link> / <Link href={getSearchUrl('', category) || '/search'}>{category}</Link> /{' '}
          <span className="active">{title}</span>
        </div>

        <div className="product-detail-tablet-grid">
          <div className="product-detail-layout product-detail-marketplace-layout">
            <div className="product-detail-gallery-column">
              <div className="product-detail-thumbnail-column">
                {images.map((image, index) => (
                  <button key={image + index} type="button" className="product-detail-thumbnail-button"
                    aria-label={'Show image ' + (index + 1)} aria-pressed={index === activeImage}
                    onMouseEnter={() => setActiveImage(index)} onClick={() => setActiveImage(index)}>
                    <img src={image} alt="" style={{ filter: shownColor?.filter }} />
                  </button>
                ))}
              </div>
              <div className="product-detail-main-image-box">
                {mainImage
                  ? <img src={mainImage} style={{ filter: shownColor?.filter }} alt={title + (shownColor ? ' - ' + shownColor.name : '')} />
                  : <div className="product-detail-image-placeholder" />}
              </div>
            </div>

            <div className="product-detail-info">
              <span className="product-detail-category">{category}</span>
              <h1 className="product-detail-title">{title}</h1>
              <div className="product-detail-rating-row">
                <span className="product-detail-rating-badge">{rating} ★</span>
                {reviewCount !== undefined && <span className="product-detail-review-count">({reviewCount.toLocaleString('en-IN')} ratings)</span>}
              </div>
              <div className="product-detail-price-block">
                <span className="product-detail-price">₹{price.toLocaleString('en-IN')}</span>
                {mrp !== undefined && mrp > price && (
                  <>
                    <span className="product-detail-mrp">₹{mrp.toLocaleString('en-IN')}</span>
                    <span className="product-detail-discount">{Math.round((1 - price / mrp) * 100)}% off</span>
                  </>
                )}
              </div>
              <p>Inclusive of all taxes</p>
              <OfferSlider offers={list(product.offers)} />
              <ServiceRow services={list(product.services)} />
              {colors.length > 0 && (
                <div>
                  <p>Colour: <strong>{shownColor?.name}</strong></p>
                  <div className="product-detail-color-row" onMouseLeave={() => setHoverColor(null)}>
                    {colors.map((item, index) => (
                      <button key={item.name} type="button" className="product-detail-color-button"
                        aria-label={item.name} aria-pressed={index === color}
                        onMouseEnter={() => { setHoverColor(index); setActiveImage(0); }}
                        onFocus={() => { setHoverColor(index); setActiveImage(0); }}
                        onBlur={() => setHoverColor(null)}
                        onClick={() => { setColor(index); setActiveImage(0); }}>
                        <img src={list(item.images)[0] ?? imageUrl} alt="" style={{ filter: item.filter }} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {list(product.variants).map(({ label, options }) => (
                <div key={label} className="product-detail-variant-group">
                  <strong>{label}:</strong>
                  {list(options).map(option => (
                    <button key={option} type="button" className="product-detail-variant-button"
                      aria-pressed={selected[label] === option}
                      onClick={() => setSelected(current => ({ ...current, [label]: option }))}>
                      {option}
                    </button>
                  ))}
                </div>
              ))}
              <p className="product-detail-keep-banner">✓ Customers usually keep this item.</p>
              {specifications.length > 0 && (
                <details className="product-detail-accordion" open>
                  <summary>Top highlights<ChevronDown size={20} aria-hidden /></summary>
                  <SpecificationRows rows={specifications} />
                </details>
              )}
              {list(product.details).map(section => (
                <details key={section.title} className="product-detail-accordion">
                  <summary>{section.title}<ChevronDown size={20} aria-hidden /></summary>
                  <SpecificationRows rows={list(section.rows)} />
                </details>
              ))}
            </div>

            <aside className="product-detail-buy-box">
              <span className="product-detail-price">₹{price.toLocaleString('en-IN')}</span>
              {product.demoDelivery && <DemoDelivery />}
              <div className="product-detail-location-row" aria-live="polite">
                <MapPin size={18} aria-hidden />
                <span>{delivery.label} {delivery.location}</span>
              </div>
              {list(product.deliveryOptions).map(option => <span key={option}>{option}</span>)}
              <strong className="product-detail-stock-text">{canAdd(product, quantity) ? 'In stock' : 'Out of stock'}</strong>
              <label className="product-detail-quantity-label">
                Quantity:
                <select value={amount} onChange={event => setAmount(Number(event.target.value))}>
                  {[1, 2, 3, 4, 5].map(number => <option key={number} value={number}>{number}</option>)}
                </select>
              </label>
              {added ? (
                <Link href="/cart" className="product-detail-pill-button product-detail-cart-pill">View Cart</Link>
              ) : (
                <button type="button" className="product-detail-pill-button product-detail-cart-pill"
                  disabled={!canAdd(product, quantity, amount)} onClick={() => hasOptions ? setPopup('cart') : addToCart()}>
                  Add to Cart
                </button>
              )}
              <button type="button" className="product-detail-pill-button product-detail-buy-pill"
                disabled={!added && !canAdd(product, quantity, amount)} onClick={buyNow}>
                Buy Now
              </button>
              <dl className="product-detail-seller-list">
                <dt>Ships from</dt><dd>Simcocart</dd>
                {sellerName && (
                  <>
                    <dt>Sold by</dt>
                    <dd>
                      {sellerName}
                      {product.sellerRating !== undefined && ' (' + product.sellerRating + ' ★)'}
                    </dd>
                  </>
                )}
                <dt>Payment</dt><dd>Secure transaction</dd>
                <dt>Gift options</dt><dd>Available at checkout</dd>
              </dl>
              <hr />
              <button type="button" className="product-detail-pill-button product-detail-wish-pill"
                aria-pressed={wished} onClick={toggleWish}>
                {wished ? 'Added to Wish List' : 'Add to Wish List'}
              </button>
            </aside>
          </div>

          {(list(product.highlights).length > 0 || description) && (
            <section className="product-detail-about-section">
              <h2>About this item</h2>
              {description && <p>{description}</p>}
              <ul className="product-detail-about-list">
                {list(product.highlights).map(item => <li key={item}>{item}</li>)}
              </ul>
            </section>
          )}
        </div>

        {(list(product.reviews).length > 0 || list(product.ratingBreakdown).length > 0) && (
          <section className="product-detail-review-section">
            <h2>Customer reviews</h2>
            <div className="product-detail-review-layout">
              <div className="product-detail-review-summary">
                <strong className="product-detail-review-score">{rating}</strong>
                <Stars value={rating} />
                {reviewCount !== undefined && <span>{reviewCount.toLocaleString('en-IN')} ratings</span>}
                {list(product.ratingBreakdown).map((percent, index) => (
                  <div key={index} className="product-detail-rating-bar-row">
                    <span>{5 - index} ★</span>
                    <div className="product-detail-rating-bar-track">
                      <div className="product-detail-rating-bar-fill" style={{ width: percent + '%' }} />
                    </div>
                    <span>{percent}%</span>
                  </div>
                ))}
              </div>
              <div className="product-detail-review-grid">
                {list(product.reviews).map((review, index) => (
                  <article key={index} className="product-detail-review-card">
                    <div className="product-detail-review-author">
                      <span className="product-detail-review-avatar" aria-hidden="true">{review.name.charAt(0)}</span>
                      <strong>{review.name}</strong>
                    </div>
                    <Stars value={review.rating} />
                    <p>{review.comment}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {popup && (
          <OptionsModal title={title} image={imageUrl} colors={colors} variants={list(product.variants)}
            initial={picked} onHide={() => setPopup(null)} onConfirm={confirmOptions} />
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
  paths: allProducts.filter(p => !!p.slug).map(p => ({ params: { slug: p.slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps = async context => {
  const product = getProductBySlug(context.params?.slug as string);
  return product ? { props: { product } } : { notFound: true };
};
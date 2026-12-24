import { useState } from 'react';
import Head from 'next/head';
import { Check, Copy } from 'lucide-react';
import { Container } from 'react-bootstrap';

import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import {
  useHomeCatalog,
  useSearchCatalog,
} from '@/components/hooks/useHomeCatalog';
import { discount } from '@/lib/merchandising';
import { COUPONS } from '@/lib/pricing';

export default function OffersPage() {
  const { loading, error } = useHomeCatalog();
  const catalog = useSearchCatalog();
  const [copied, setCopied] = useState('');
  const [copyError, setCopyError] = useState('');
  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setCopyError('');
      window.setTimeout(
        () => setCopied((current) => (current === code ? '' : current)),
        2000,
      );
    } catch {
      setCopyError(
        'Could not copy. Please type the code ' + code + ' at checkout.',
      );
    }
  };
  const products = catalog
    .filter((product) => discount(product) > 0)
    .sort((a, b) => discount(b) - discount(a));

  return (
    <Container className="category-page">
      <Head>
        <title>Winter Season Offers | Simcocart</title>
      </Head>
      <section
        className="offers-coupon-section"
        aria-labelledby="offers-coupon-heading"
      >
        <h2 id="offers-coupon-heading" className="offers-coupon-heading">
          Coupons for you
        </h2>
        <ul className="offers-coupon-list">
          {COUPONS.map((coupon) => (
            <li key={coupon.code} className="offers-coupon-card">
              <div className="offers-coupon-info">
                <strong className="offers-coupon-discount">
                  {coupon.type === 'percent'
                    ? coupon.value + '% OFF'
                    : coupon.type === 'flat'
                      ? '₹' + coupon.value + ' OFF'
                      : 'FREE DELIVERY'}
                </strong>
                <span>
                  {coupon.minSubtotal
                    ? 'On orders of ₹' + coupon.minSubtotal + ' or more'
                    : 'On any order'}
                </span>
                {coupon.maxDiscount ? (
                  <small>Save up to ₹{coupon.maxDiscount}</small>
                ) : null}
              </div>
              <div className="offers-coupon-footer">
                <span className="offers-coupon-code">{coupon.code}</span>
                <button
                  type="button"
                  className="offers-coupon-copy"
                  onClick={() => copyCode(coupon.code)}
                >
                  {copied === coupon.code ? (
                    <Check size={16} aria-hidden />
                  ) : (
                    <Copy size={16} aria-hidden />
                  )}
                  {copied === coupon.code ? 'Copied' : 'Copy code'}
                </button>
              </div>
            </li>
          ))}
        </ul>
        <p role="status" className="offers-coupon-status">
          {copyError}
        </p>
      </section>
      {loading ? (
        <p role="status">Loading products…</p>
      ) : error ? (
        <p role="alert">
          Could not load products. Please refresh to try again.
        </p>
      ) : (
        <ProductListingLayout
          home
          title="Winter Season Offers"
          products={products}
        />
      )}
    </Container>
  );
}
import Link from 'next/link';
import { Container } from 'react-bootstrap';
import HomeSlider from './HomeSlider';
import ProductCard from '@/components/comman/ProductCard/ProductCard';
import SellerCard from '@/components/seller/SellerCard';
import { useHomeCatalog, useSearchCatalog } from '@/components/hooks/useHomeCatalog';
import { usePincode } from '@/components/hooks/useHeaderState';
import { byPopularity, discount, fastest, trending } from '@/lib/merchandising';
import type { Product } from '@/components/hooks/useProductFilters';
import { listSellers } from '@/lib/sellers';
import { COUPONS } from '@/lib/pricing';

const SEASONAL = { title: 'Winter Season Offers', text: 'Warm up your wardrobe and home this season.', href: '/offers' };

function ProductRow({ title, href, products, badge }: { title: string; href: string; products: Product[]; badge: (product: Product) => string }) {
  if (!products.length) return null;
  return (
    <section className="home-highlight-section">
      <Container>
        <div className="home-highlight-head">
          <h2 className="home-highlight-title">{title}</h2>
          <Link href={href} className="home-highlight-link">View all →</Link>
        </div>
        <HomeSlider>
          {products.slice(0, 4).map((product) => (
            <div key={product.slug} className="home-highlight-item">
              {badge(product) && <span className="home-highlight-badge">{badge(product)}</span>}
              <ProductCard product={product} />
            </div>
          ))}
        </HomeSlider>
      </Container>
    </section>
  );
}

export default function HomeHighlights() {
  const { loading, error } = useHomeCatalog();
  const catalog = useSearchCatalog();
  const { pincode } = usePincode();
  const coupon = COUPONS[0];
  const area = pincode.slice(0, 3);
  const allSellers = listSellers(catalog).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const nearby = allSellers.filter((seller) => area && seller.pincode?.startsWith(area));
  const sellers = nearby.length ? nearby : allSellers;
  const flagged = trending(catalog);
  const popular = flagged.length ? flagged : [...catalog].sort(byPopularity);
  const quickest = catalog.filter((product) => product.delivery?.minutes != null).sort(fastest);

  const ready = !loading && !error;

  return (
    <>
      {ready && (
        <ProductRow title="Trending Now" href="/trending" products={popular}
          badge={(product) => (discount(product) > 0 ? '-' + Math.round(discount(product)) + '%' : 'HOT')} />
      )}
      <Container>
        <Link href={SEASONAL.href} className="home-seasonal-banner">
          <span>
            <strong className="home-seasonal-banner-title">{SEASONAL.title}</strong>
            <span className="home-seasonal-banner-text">{SEASONAL.text}{coupon ? ' Use code ' + coupon.code + '.' : ''}</span>
          </span>
          <span className="home-seasonal-banner-button">Shop offers →</span>
        </Link>
      </Container>
      {ready && (
        <div className="home-fastest-band">
          <ProductRow title="Fastest Delivery" href="/fastest-delivery" products={quickest}
            badge={(product) => '' + product.delivery?.minutes + ' min'} />
        </div>
      )}
      {ready && sellers.length > 0 && (
        <section className="home-highlight-section home-seller-section">
          <Container>
            <div className="home-highlight-head">
              <h2 className="home-highlight-title">{nearby.length ? 'Local Sellers Near You' : 'Popular Sellers'}</h2>
              <Link href="/sellers" className="home-highlight-link">View all →</Link>
            </div>
            <HomeSlider>
              {sellers.slice(0, 4).map((seller) => (
                <div key={seller.id ?? seller.name}><SellerCard seller={seller} variant="detailed" /></div>
              ))}
            </HomeSlider>
          </Container>
        </section>
      )}
    </>
  );
}

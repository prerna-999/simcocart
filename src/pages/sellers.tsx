import Link from 'next/link';
import { Col, Container, Row } from 'react-bootstrap';
import { allProducts } from '@/data/allProducts';
import { getSearchUrl } from '@/lib/Header';

const sellers = new Map<string, Set<string>>();
for (const { sellerName, category } of allProducts) {
  if (typeof sellerName !== 'string') continue;
  const categories = sellers.get(sellerName) ?? new Set<string>();
  categories.add(category);
  sellers.set(sellerName, categories);
}

export default function SellersPage() {
  return (
    <Container className="py-4">
      <h1 className="product-listing-title mb-4">Sellers</h1>
      <Row className="g-3">
        {Array.from(sellers, ([name, categories]) => (
          <Col key={name} xs={12} md={6} lg={4}>
            <section className="product-card p-4 h-100">
              <h2 className="h5">{name}</h2>
              <p className="flex-grow-1 text-capitalize">{Array.from(categories).join(', ')}</p>
              <Link href={getSearchUrl(name)} aria-label={'Shop products from ' + name}>
                Shop products
              </Link>
            </section>
          </Col>
        ))}
      </Row>
    </Container>
  );
}

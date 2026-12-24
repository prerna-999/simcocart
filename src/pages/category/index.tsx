import Head from 'next/head';
import Link from 'next/link';
import { Container, Row, Col } from 'react-bootstrap';
import { categories } from '@/data/categoryCatalog';

export default function CategoryPage() {
  return (
    <Container className="category-page">
      <Head><title>Shop by Categories | Simcocart</title></Head>
      <h1 className="category-heading mb-3">Shop by Categories</h1>
      {/* <Row xs={2} md={3} lg={4} className="g-3"> */}
      <Row xs={2} md={3} lg={6} className="g-3">
        {categories.map(parent => (
          <Col key={parent.slug}>
            <Link href={'/category/' + parent.slug} className="subcategory-card">
              <span className="subcategory-card-media">
                <img src={parent.image} alt="" className="subcategory-card-image" loading="lazy" />
              </span>
              <span className="subcategory-card-title">{parent.name}</span>
            </Link>
          </Col>
        ))}
      </Row>
    </Container>
  );
}

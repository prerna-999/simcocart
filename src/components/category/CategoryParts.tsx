import Link from 'next/link';
import { Row, Col } from 'react-bootstrap';
import type { ParentCategory, Subcategory } from '@/data/categoryCatalog';

export function SubcategoryCard({ parent, item }: { parent: ParentCategory; item: Subcategory }) {
  return (
    <Link href={`/category/${parent.slug}/${item.slug}`} className="subcategory-card">
      <span className="subcategory-card-media">
        <img src={item.image} alt="" className="subcategory-card-image" loading="lazy" />
      </span>
      <span className="subcategory-card-title">{item.name}</span>
    </Link>
  );
}

export function SubcategoryGrid({ parent }: { parent: ParentCategory }) {
  return (
    // <Row xs={2} md={3} lg={4} className="g-3">
    <Row xs={2} md={3} lg={6} className="g-3">
      {parent.subcategories.map(item => <Col key={item.slug}><SubcategoryCard parent={parent} item={item} /></Col>)}
    </Row>
  );
}

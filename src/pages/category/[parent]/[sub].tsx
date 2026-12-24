import Head from 'next/head';
import Link from 'next/link';
import type { GetStaticPaths, GetStaticProps } from 'next';
import { useMemo } from 'react';
import { Container } from 'react-bootstrap';

import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import {
  categories,
  getCategory,
  getFilters,
  getProducts,
} from '@/data/categoryCatalog';

interface Props {
  parentSlug: string;
  subSlug: string;
}

export default function SubcategoryPage({ parentSlug, subSlug }: Props) {
  const { parent, item } = getCategory(parentSlug, subSlug)!;

  const filters = useMemo(() => getFilters(parent, item), [parent, item]);

  const products = useMemo(
    () => getProducts(parent.slug, item.name),
    [parent, item]
  );

  const title = parent.brands ? item.name : `${parent.name}’s ${item.name}`;

  const nav = useMemo(
    () => ({
      parent: parent.slug,
      sub: item.slug,
      items: categories.map((c) => ({
        slug: c.slug,
        name: c.name,
        subs: c.subcategories.map((s) => ({
          slug: s.slug,
          name: s.name,
          count: getProducts(c.slug, s.name).length,
        })),
      })),
    }),
    [parent, item]
  );

  return (
    <Container className="category-page">
      <Head>
        <title>{`${title} | Simcocart`}</title>
      </Head>

      <nav className="category-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link> /{' '}
        <Link href="/category">Categories</Link> /{' '}
        <Link href={'/category/' + parent.slug}>{parent.name}</Link> /{' '}
        <span>{item.name}</span>
      </nav>

      <ProductListingLayout
        key={parent.slug + item.slug}
        home
        exclusive
        nav={nav}
        title={title}
        products={products}
        filters={filters}
      />
    </Container>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: categories.flatMap((p) =>
    p.subcategories.map((s) => ({
      params: { parent: p.slug, sub: s.slug },
    }))
  ),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => ({
  props: {
    parentSlug: String(params?.parent),
    subSlug: String(params?.sub),
  },
});
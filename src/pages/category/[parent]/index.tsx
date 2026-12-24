import Head from 'next/head';
import Link from 'next/link';
import type { GetStaticPaths, GetStaticProps } from 'next';
import { Container } from 'react-bootstrap';

import { SubcategoryGrid } from '@/components/category/CategoryParts';
import { categories } from '@/data/categoryCatalog';

interface Props {
  parentSlug: string;
}

export default function ParentCategoryPage({ parentSlug }: Props) {
  const parent = categories.find((c) => c.slug === parentSlug)!;

  return (
    <Container className="category-page">
      <Head>
        <title>{`${parent.name} | Simcocart`}</title>
      </Head>

      <nav className="category-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link> /{' '}
        <Link href="/category">Categories</Link> /{' '}
        <span>{parent.name}</span>
      </nav>

      <h1 className="category-heading mt-3 mb-3">{parent.name}</h1>

      <SubcategoryGrid parent={parent} />
    </Container>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: categories.map((c) => ({
    params: { parent: c.slug },
  })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => ({
  props: {
    parentSlug: String(params?.parent),
  },
});
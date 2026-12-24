import { useEffect, useState } from 'react';
import { categories } from '@/data/categoryCatalog';

export type SellerCategory = {
  slug: string;
  name: string;
  subcategories: { slug: string; name: string }[];
};

const API = process.env.NEXT_PUBLIC_CATEGORIES_URL?.trim();

// Demo list, shown until the dashboard API is set (or if it fails).
const DEMO: SellerCategory[] = categories.map(({ slug, name, subcategories }) => ({
  slug,
  name,
  subcategories: subcategories.map((s) => ({ slug: s.slug, name: s.name })),
}));

const isCategory = (c: SellerCategory) => !!c?.slug && !!c.name && Array.isArray(c.subcategories);

export function useSellerCategories() {
  const [list, setList] = useState<SellerCategory[]>(API ? [] : DEMO);

  useEffect(() => {
    if (!API) return;
    const controller = new AbortController();
    fetch(API, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) =>
        setList(Array.isArray(data) && data.length && data.every(isCategory) ? data : DEMO),
      )
      .catch(() => {
        if (!controller.signal.aborted) setList(DEMO);
      });
    return () => controller.abort();
  }, []);

  return list;
}

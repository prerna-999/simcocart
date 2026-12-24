import { Product } from '@/components/hooks/useProductFilters';
import { HomeProducts } from './HomeProduct';
import { mobiledata } from './MobileData';
import { ElectronicsProducts } from './ElectronicsProducts';
import { categoryProducts } from './categoryCatalog';

export const allProducts: Product[] = [...HomeProducts, ...mobiledata, ...ElectronicsProducts];

export function getProductBySlug(slug: string): Product | undefined {
  return [...allProducts, ...categoryProducts].find(
    (p) => p.slug.toString().trim().toLowerCase() === slug.toString().trim().toLowerCase(),
  );
}
const departments: Record<string, string> = {
  suits: 'fashion',
  shirts: 'fashion',
  't-shirts': 'fashion',
  slippers: 'fashion',
  mobiles: 'electronics',
  earbuds: 'electronics',
  smartwatches: 'electronics',
  'power-banks': 'electronics',
  speakers: 'electronics',
};

export function searchProducts(query: string, category = '', products = allProducts) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  const filter = category.trim().toLowerCase().replace(/\s+/g, '-');
  return products.filter((product) => {
    const group = product.category.toLowerCase().replace(/\s+/g, '-');
    const department = product.department?.toLowerCase() || departments[group];
    if (filter && filter !== group && filter !== department) return false;
    const text = [
      product.title,
      product.brand,
      product.category,
      product.subcategory,
      department,
      product.sellerName,
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

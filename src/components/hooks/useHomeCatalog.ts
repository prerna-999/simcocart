import { createContext, useContext, useEffect, useState } from 'react';
import type { Product } from './useProductFilters';
import { HomeProducts } from '@/data/HomeProduct';
import { usePincode } from './useHeaderState';
import { PINCODE_REGEX } from '@/lib/Header';
import { allProducts } from '@/data/allProducts';
import { prepareProducts, type Merchandising } from '@/lib/merchandising';

const endpoint = process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim();
type Catalog = {
  products: Product[];
  settings?: Merchandising;
  pincode?: string;
  loading?: boolean;
  error?: boolean;
};
const initial: Catalog = endpoint ? { products: [], loading: true } : { products: HomeProducts };
export const CatalogContext = createContext<Catalog>(initial);
export const useHomeCatalog = () => useContext(CatalogContext);

export function useSearchCatalog() {
  const catalog = useHomeCatalog();
  return endpoint ? catalog.products : allProducts;
}

function validProduct(p: Product) {
  return p && [p.slug, p.title, p.category].every(v => typeof v === 'string' && v.trim()) &&
    Number.isFinite(p.price) && p.price >= 0 && Number.isFinite(p.rating) &&
    ['sellerName','imageUrl','brand','description','ram','storage','sellerCity','sellerArea','sellerPincode','subcategory','department'].every(k => p[k] == null || typeof p[k] === 'string') &&
    ['reviewCount','mrp','stock'].every(k => p[k] == null || Number.isFinite(p[k]));
}

export function useCatalogState(): Catalog {
  const { pincode, area, ready } = usePincode();
  const areaName = area?.area;
  const latitude = area?.latitude;
  const longitude = area?.longitude;
  const [state, setState] = useState(initial);
  useEffect(() => {
    if (!endpoint || !ready) return;
    const controller = new AbortController();
    setState(initial);
    async function load(urlString: string) {
      const url = new URL(urlString, window.location.origin);
      if (PINCODE_REGEX.test(pincode)) url.searchParams.set('pincode', pincode);
      if (areaName) url.searchParams.set('area', areaName);
      if (latitude != null && longitude != null) {
        url.searchParams.set('latitude', String(latitude));
        url.searchParams.set('longitude', String(longitude));
      }
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) throw new Error('Product request failed');
      const body = await response.json();
      const products: Product[] = Array.isArray(body) ? body : body.products;
      if (!Array.isArray(products) || !products.every(validProduct) ||
          new Set(products.map(p => p.slug)).size !== products.length) throw new Error('Invalid products');
      const total = body.total ?? body.totalCount ?? body.pagination?.total;
      if (total > products.length || body.hasMore || body.nextCursor || body.next ||
          body.totalPages > 1 || body.pagination?.totalPages > 1 || body.pagination?.hasMore) {
        throw new Error('The complete catalog is required for local filtering');
      }
      const settings: Merchandising = body.merchandising ?? {};
      const pin = PINCODE_REGEX.test(pincode) ? pincode : '';
      const items = prepareProducts(products, settings, pin);
      if (!controller.signal.aborted) setState({ products: items, settings, pincode: pin });
    }
    load(endpoint).catch(() => {
      if (!controller.signal.aborted) setState({ products: [], error: true });
    });
    return () => controller.abort();
  }, [ready, pincode, areaName, latitude, longitude]);
  return state;
}

import { showToast } from "@/components/feedback";
import { useEffect, useState } from 'react';
import type { Product } from './useProductFilters';
import { allProducts } from '@/data/allProducts';

const KEY = 'simcocart_wishlist';
const EVENT = 'wishlist-updated';

function readWishlist(): Product[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '[]');
    const products: Product[] = Array.isArray(saved) ? saved.filter(p => p && typeof p.slug === 'string' && typeof p.title === 'string' && Number.isFinite(p.price)) : [];
    // Preserve favourites saved by the previous detail page.
    if (localStorage.getItem(KEY) === null) {
      for (const product of allProducts) {
        if (localStorage.getItem('simcocart_wish_' + product.slug) === '1' && !products.some(p => p.slug === product.slug)) products.push(product);
      }
    }
    return products;
  } catch { return []; }
}

export function toggleWishlist(product: Product) {
  const current = readWishlist();
  const next = current.some(p => p.slug === product.slug)
    ? current.filter(p => p.slug !== product.slug) : [...current, product];
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch { showToast('Could not save your wishlist. Please enable browser storage.'); }
}

export function useWishlist() {
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => {
    const sync = () => setProducts(readWishlist());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return products;
}

import { Minus, Plus, ShoppingCart } from 'lucide-react';
import { useCart } from '@/components/hooks/useHeaderState';
import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import type { Product } from '@/components/hooks/useProductFilters';
import { canAdd, changeCart } from '@/lib/Header';

interface CartControlProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
  detail?: boolean;
}

export default function CartControl({ product, onAddToCart, detail }: CartControlProps) {
  const catalog = useHomeCatalog();
  const remote = !!process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim() && catalog.products.includes(product);
  const { slug, title } = product;
  const qty = useCart().find(line => line.product.slug === slug)?.qty ?? 0;
  const available = canAdd(product, qty);

  if (!qty) {
    return (
      <button
        type="button"
        className={detail ? 'product-detail-btn product-detail-btn-primary' : 'product-card-add-btn'}
        disabled={!available}
        onClick={() => onAddToCart ? onAddToCart(product) : changeCart(slug, 1, remote ? product : undefined)}
      >
        <ShoppingCart size={16} aria-hidden />
        {available ? <span>Add<span className="cart-label-end"> to Cart</span></span> : 'Out of stock'}
      </button>
    );
  }

  return (
    <div className="product-card-quantity" role="group" aria-label={'Quantity for ' + title}>
      <button type="button" aria-label={'Decrease ' + title} onClick={() => changeCart(slug, -1)}>
        <Minus size={16} aria-hidden />
      </button>
      <output aria-live="polite">{qty}</output>
      <button type="button" aria-label={'Increase ' + title} disabled={!available} onClick={() => changeCart(slug, 1, remote ? product : undefined)}>
        <Plus size={16} aria-hidden />
      </button>
    </div>
  );
}

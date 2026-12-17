import { getProductBySlug } from '@/data/allProducts';
import { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingCart } from 'lucide-react';
import { getDemoDetails } from '@/data/productDetailDemo';
import { useCart } from '@/components/hooks/useHeaderState';
import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import type { Product } from '@/components/hooks/useProductFilters';
import { canAdd, changeCart } from '@/lib/Header';
import OptionsModal, { getOptionGroups, type OptionSource } from './OptionsModal';

interface CartControlProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
  detail?: boolean;
}

export default function CartControl({ product, onAddToCart, detail }: CartControlProps) {
  const catalog = useHomeCatalog();
  const remote = !getProductBySlug(product.slug) || (!!process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim() && catalog.products.some(item => item.slug === product.slug));
  const { slug, title } = product;
  const qty = useCart().find(line => line.product.slug === slug)?.qty ?? 0;
  const inCart = useCart().reduce((sum, line) => line.product.slug === slug ? sum + line.qty : sum, 0);
  const available = canAdd(product, inCart);

  // "added" lives only on this page, so coming back shows "Add to Cart" again
  const [added, setAdded] = useState(false);
  const [open, setOpen] = useState(false);

  // getDemoDetails is dummy data; real colours/sizes on the product override it
  const info = { ...getDemoDetails(product), ...product } as OptionSource;
  const groups = getOptionGroups(info);

  const add = (options = '') => {
    if (onAddToCart) onAddToCart(product);
    else changeCart(slug, 1, remote ? product : undefined, options);
    setOpen(false);
    setAdded(true);
  };

  if (!detail) {
    if (added) {
      return (
        <Link href="/cart" className="product-card-add-btn product-card-view-cart">
          <ShoppingCart size={16} aria-hidden /> View Cart
        </Link>
      );
    }
    return (
      <>
        <button type="button" className="product-card-add-btn" disabled={!available}
          onClick={() => groups.length ? setOpen(true) : add()}>
          <ShoppingCart size={16} aria-hidden />
          {available ? <span>Add<span className="cart-label-end"> to Cart</span></span> : 'Out of stock'}
        </button>

        {open && (
          <OptionsModal title={title} image={product.imageUrl} colors={info.colors} variants={info.variants}
            onHide={() => setOpen(false)} onConfirm={add} />
        )}
      </>
    );
  }

  if (!qty) {
    return (
      <button
        type="button"
        className="product-detail-btn product-detail-btn-primary"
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

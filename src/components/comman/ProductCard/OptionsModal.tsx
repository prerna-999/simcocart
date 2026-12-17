import { useState } from 'react';
import { Modal } from 'react-bootstrap';
import { Minus, Plus, ShoppingCart } from 'lucide-react';
import type { Product } from '@/components/hooks/useProductFilters';
import type { VariantGroup } from '@/data/productOptions';
import type { LineOverride } from '@/lib/Header';

// Still used by the product detail page
export interface OptionSource {
  colors?: { name: string; filter?: string; images?: string[] }[];
  variants?: { label: string; options: string[] }[];
}
export const getOptionGroups = ({ colors, variants }: OptionSource) => [
  ...(colors?.length ? [{ label: 'Colour', options: colors.map(color => color.name) }] : []),
  ...(variants ?? []),
].filter(group => group.options.length);

interface Props {
  product: Product;
  groups: VariantGroup[];
  cart: { options: string; qty: number }[]; // lines of this product already in the cart
  onHide: () => void;
  another?: boolean; // opened from the cart
  onConfirm: (options: string, quantity: number, line: LineOverride) => void;
}

const money = (n: number) => '₹' + n.toLocaleString('en-IN');

// Mount this only while the popup is open, so the selection starts fresh each time
export default function OptionsModal({ product, groups, cart, onHide, onConfirm, another }: Props) {
  const [selected, setSelected] = useState<Record<string, string>>(() => Object.fromEntries(groups.flatMap(g => {
    const own = [product.color, product.ram, product.storage].map(v => String(v).replace(/(\d)GB/, '$1 GB'));
    const match = g.options.find(o => own.includes(o.value)) ?? (g.options.length === 1 ? g.options[0] : undefined);
    return match && match.stock !== 0 ? [[g.label, match.value]] : [];
  })));
  const [quantity, setQuantity] = useState(1);

  const chosen = groups.flatMap(g => g.options.filter(o => o.value === selected[g.label]));
  const missing = groups.filter(g => !selected[g.label]).map(g => g.label);
  const extra = chosen.reduce((sum, o) => sum + (o.price ?? 0), 0);
  const price = product.price + extra;
  const mrp = product.mrp ? product.mrp + extra : undefined;
  const image = chosen.find(o => o.image)?.image ?? product.imageUrl;
  const options = groups.map(g => g.label + ': ' + selected[g.label]).join(', ');

  const limits = chosen.flatMap(o => (o.stock === undefined ? [] : [o.stock]));
  const variantStock = limits.length ? Math.min(...limits) : undefined;
  const inLine = cart.find(line => line.options === options)?.qty ?? 0;
  const inCart = cart.reduce((sum, line) => sum + line.qty, 0);
  const left = product.inStock === false ? 0 : Math.max(0, Math.min(
    variantStock === undefined ? Infinity : variantStock - inLine,
    product.stock === undefined ? Infinity : product.stock - inCart,
  ));
  const qty = Math.min(quantity, Math.max(1, left));

  return (
    <Modal show onHide={onHide} centered scrollable fullscreen="sm-down" className="card-options-modal">
      <Modal.Header closeButton>
        <div>
          <Modal.Title as="h2" className="card-options-title">{another ? 'Add another size / color' : product.title}</Modal.Title>
          {another && <p className="card-options-sub">{product.title}</p>}
        </div>
      </Modal.Header>
      <Modal.Body>
        {!another && <div className="card-options-summary">
          {image && <img src={image} alt={product.title} />}
          <div>
            <strong className="card-options-price">{money(price)}</strong>
            {mrp && mrp > price && <>
              <del>{money(mrp)}</del>
              <span className="card-options-off">{Math.round((1 - price / mrp) * 100)}% off</span>
            </>}
            <p role="status" className={left ? 'card-options-stock' : 'card-options-stock is-out'}>
              {!left ? 'Out of stock' : left <= 5 ? `Only ${left} left` : 'In stock'}
            </p>
          </div>
        </div>}

        {groups.map(g => (
          <div key={g.label} className="card-options-group">
            <p>{g.label}: <strong>{selected[g.label] ?? 'Select'}</strong></p>
            <div className="card-options-list">
              {g.options.map(o => (
                <button key={o.value} type="button" className="card-options-item" disabled={o.stock === 0}
                  aria-pressed={selected[g.label] === o.value}
                  onClick={() => { setSelected(s => ({ ...s, [g.label]: o.value })); setQuantity(1); }}>
                  {o.swatch && <span className="card-options-swatch" style={{ background: o.swatch }} />}
                  {o.value}
                  {another && cart.map(line => line.options.split(', ').includes(g.label + ': ' + o.value) ? line.qty : 0).reduce((a, b) => a + b, 0) > 0 &&
                    <small className="card-options-incart">In cart · {cart.reduce((a, line) => a + (line.options.split(', ').includes(g.label + ': ' + o.value) ? line.qty : 0), 0)}</small>}
                </button>
              ))}
            </div>
          </div>
        ))}

        {!another && <div className="card-options-group card-options-qty">
          <span>Quantity</span>
          <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQuantity(qty - 1)}><Minus size={16} /></button>
          <output>{qty}</output>
          <button type="button" aria-label="Increase quantity" disabled={qty >= left} onClick={() => setQuantity(qty + 1)}><Plus size={16} /></button>
        </div>}
      </Modal.Body>
      <Modal.Footer>
        <button type="button" className="product-card-add-btn card-options-submit" disabled={!!missing.length || !left}
          onClick={() => onConfirm(options, qty, { price, mrp, imageUrl: image, variantStock })}>
          <ShoppingCart size={16} aria-hidden />
          {missing.length ? 'Select ' + missing.join(', ') : another ? 'Add to Cart' : `Add to Cart · ${money(price * qty)}`}
        </button>
      </Modal.Footer>
    </Modal>
  );
}

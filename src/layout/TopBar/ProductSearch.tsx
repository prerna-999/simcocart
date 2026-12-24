import { useEffect, useId, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FiSearch } from 'react-icons/fi';
import { searchProducts } from '@/data/allProducts';
import { useSearchCatalog } from '@/components/hooks/useHomeCatalog';
import { productHref, getSearchUrl } from '@/lib/Header';
import { sellerHref } from '@/lib/sellers';
import {
  buildCategoryIndex,
  buildSellerIndex,
  filterCategories,
  filterSellers,
  highlightParts,
} from '@/lib/searchIndex';

interface Props {
  placeholder: string;
  category?: string;
  onClose?: () => void;
}

type Option = { id: string; label: string; detail?: string; href: string; all?: boolean };
type Group = { key: string; title: string; items: Option[] };

const DEBOUNCE_MS = 150;

// Matched text is wrapped in <mark>. Everything is rendered as plain text (React escapes it).
function Marked({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightParts(text, query).map((part, index) =>
        part.match ? <mark key={index}>{part.text}</mark> : part.text,
      )}
    </>
  );
}

export default function ProductSearch({ placeholder, category, onClose }: Props) {
  const router = useRouter();
  const uid = useId();
  const products = useSearchCatalog();
  const [query, setQuery] = useState('');
  const [typed, setTyped] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  // Debounce the suggestion work so typing stays smooth on big catalogs.
  useEffect(() => {
    const timer = window.setTimeout(() => setTyped(query), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  // Seller and category indexes are built once per catalog, not per keystroke.
  const scoped = useMemo(
    () => (category ? searchProducts('', category, products) : products),
    [category, products],
  );
  const sellerIndex = useMemo(() => buildSellerIndex(scoped), [scoped]);
  const categoryIndex = useMemo(() => buildCategoryIndex(scoped), [scoped]);
  const remote = !!process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim();
  const text = typed.trim();
  const showList = open && !!query.trim() && !!text;

  const { groups, options } = useMemo(() => {
    const result: Group[] = [];
    if (!text) return { groups: result, options: [] as Option[] };
    let count = 0;
    const next = (kind: string, label: string, href: string, detail?: string): Option => ({
      id: kind + '-' + count++,
      label,
      href,
      detail,
    });
    const categories = category
      ? []
      : filterCategories(categoryIndex, text)
          .slice(0, 3)
          .map((item) => next('category', item.label, item.href, item.parentLabel));
    const sellers = filterSellers(sellerIndex, text)
      .slice(0, 3)
      .map((seller) =>
        next(
          'seller',
          seller.name,
          seller.id ? sellerHref(seller.id) : getSearchUrl(seller.name),
          [seller.rating !== undefined ? '★ ' + seller.rating : '', seller.city ?? '']
            .filter(Boolean)
            .join(' · '),
        ),
      );
    const found = searchProducts(text, category, products)
      .slice(0, 5)
      .map((product) => next('product', product.title, productHref(product.slug, remote)));
    if (categories.length)
      result.push({ key: 'categories', title: 'Categories', items: categories });
    if (sellers.length) result.push({ key: 'sellers', title: 'Sellers', items: sellers });
    if (found.length) result.push({ key: 'products', title: 'Products', items: found });
    const flat = result.flatMap((group) => group.items);
    const all = getSearchUrl(text, category);
    if (all)
      flat.push({ id: 'all', label: 'See all results for “' + text + '”', href: all, all: true });
    return { groups: result, options: flat };
  }, [text, category, categoryIndex, sellerIndex, products, remote]);

  const finish = () => {
    setOpen(false);
    setActive(-1);
    onClose?.();
  };
  const optionId = (index: number) => uid + '-option-' + index;
  const listId = uid + '-listbox';

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!options.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActive((current) =>
        event.key === 'ArrowDown'
          ? (current + 1) % options.length
          : current <= 0
            ? options.length - 1
            : current - 1,
      );
    } else if (event.key === 'Enter' && showList && active >= 0 && options[active]) {
      event.preventDefault();
      router.push(options[active].href);
      finish();
    }
  };

  let index = -1;
  const renderOption = (option: Option) => {
    index += 1;
    const position = index;
    const selected = position === active;
    return (
      <Link
        key={option.id}
        id={optionId(position)}
        href={option.href}
        role="option"
        aria-selected={selected}
        tabIndex={-1}
        className={(option.all ? 'search-suggestion-all ' : '') + (selected ? 'is-active' : '')}
        onClick={finish}
      >
        <span className="search-suggestion-label">
          {option.all ? option.label : <Marked text={option.label} query={text} />}
        </span>
        {option.detail && <span className="search-suggestion-detail">{option.detail}</span>}
      </Link>
    );
  };

  return (
    <form
      className={onClose ? 'mobile-menu-search' : 'search-form'}
      role="search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
          setActive(-1);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false);
          setActive(-1);
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const url = getSearchUrl(query, category);
        if (url) {
          router.push(url);
          finish();
        }
      }}
    >
      <input
        type="search"
        role="combobox"
        className={onClose ? 'mobile-search-input' : 'search-input'}
        aria-label="Search products"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
        placeholder={placeholder}
        autoComplete="off"
        value={query}
        onFocus={() => setOpen(true)}
        onKeyDown={onInputKeyDown}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
      />
      <button
        type="submit"
        className={onClose ? 'mobile-search-btn' : 'search-btn'}
        aria-label="Search"
      >
        <FiSearch />
      </button>
      {showList && (
        // Keep focus in the input while the pointer is pressed on the list.
        <div
          className="search-suggestions"
          id={listId}
          role="listbox"
          aria-label="Search suggestions"
          onMouseDown={(event) => event.preventDefault()}
        >
          {groups.length ? (
            groups.map((group) => (
              <div key={group.key} role="group" aria-labelledby={uid + '-' + group.key}>
                <div className="search-suggestion-heading" id={uid + '-' + group.key}>
                  {group.title}
                </div>
                {group.items.map(renderOption)}
              </div>
            ))
          ) : (
            <div
              role="option"
              aria-selected="false"
              aria-disabled="true"
              className="search-suggestion-empty"
            >
              No suggestions
            </div>
          )}
          {options.filter((option) => option.all).map(renderOption)}
        </div>
      )}
    </form>
  );
}
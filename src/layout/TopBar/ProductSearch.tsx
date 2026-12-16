import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { FiSearch } from "react-icons/fi";
import { searchProducts } from "@/data/allProducts";
import { useSearchCatalog } from "@/components/hooks/useHomeCatalog";
import { productHref, getSearchUrl } from "@/lib/Header";

interface Props {
  placeholder: string;
  category?: string;
  onClose?: () => void;
}

export default function ProductSearch({ placeholder, category, onClose }: Props) {
  const router = useRouter();
  const products = useSearchCatalog();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const suggestions = open && query.trim() ? searchProducts(query, category, products).slice(0, 5) : [];

  const finish = () => {
    setOpen(false);
    onClose?.();
  };

  return (
    <form
      className={onClose ? "mobile-menu-search" : "search-form"}
      role="search"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === "Escape") setOpen(false);
      }}
      onSubmit={event => {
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
        className={onClose ? "mobile-search-input" : "search-input"}
        aria-label="Search products"
        placeholder={placeholder}
        autoComplete="off"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={event => {
          setQuery(event.target.value);
          setOpen(true);
        }}
      />
      <button type="submit" className={onClose ? "mobile-search-btn" : "search-btn"} aria-label="Search">
        <FiSearch />
      </button>
      {suggestions.length > 0 && (
        <div className="search-suggestions">
          {suggestions.map(product => (
            <Link key={product.slug} href={productHref(product.slug, !!process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim())} onClick={finish}>
              {product.title}
            </Link>
          ))}
        </div>
      )}
    </form>
  );
}

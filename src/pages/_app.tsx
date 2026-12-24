import '@/styles/globals.css';
import type { AppProps } from 'next/app';
import '../../public/assets/css/main.css';
import '../../public/assets/css/themes/_index.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import '../../public/assets/css/components/category.css';
import '../../public/assets/css/components/cart.css';
import '../../public/assets/css/components/orders.css';
import '../../public/assets/css/components/reviews.css';
import '../../public/assets/css/components/feedback.css';

import { ToastHost } from '@/components/feedback';
import { CartContext, useCartState } from '@/components/hooks/useHeaderState';
import {
  CatalogContext,
  useCatalogState,
} from '@/components/hooks/useHomeCatalog';
import Header from '@/layout/TopBar';
import Footer from '@/layout/footer/Footer';

export default function App({ Component, pageProps }: AppProps) {
  const catalog = useCatalogState();

  const cart = useCartState().map((line) => {
    if (!line.remote) return line;

    const product = catalog.products.find((p) => p.slug === line.product.slug);

    return {
      ...line,
      product: product
        ? { ...product, ...line.override }
        : { ...line.product, inStock: false },
    };
  });

  return (
    <CatalogContext.Provider value={catalog}>
      <CartContext.Provider value={cart}>
        <a className="fb-skip-link" href="#main-content">
          Skip to main content
        </a>
        <Header />
        <main id="main-content" tabIndex={-1}>
          <Component {...pageProps} />
        </main>
        <Footer />
        <ToastHost />
      </CartContext.Provider>
    </CatalogContext.Provider>
  );
}
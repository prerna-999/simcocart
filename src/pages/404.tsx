import Head from "next/head";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="fb-404">
      <Head>
        <title>Page not found | Simcocart</title>
        <meta name="robots" content="noindex" />
      </Head>
      <h1>Page not found</h1>
      <p>The link may be old or mistyped. Search for what you need.</p>
      <form action="/search" role="search">
        <input type="search" name="q" aria-label="Search products" className="form-control mx-auto mw-100" style={{ width: 360 }} />
      </form>
      <Link href="/">Home</Link> <Link href="/sellers">Sellers</Link> <Link href="/orders">Your orders</Link>
    </div>
  );
}

import type { HeaderConfig, MenuItem, MenuSection, NavItem } from "@/types/header";

/* Top nav bar (desktop) */
const navItems: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Categories", action: "categories" },
  { label: "Sellers", href: "/sellers" },
  { label: "Cart", href: "/cart" },
  { label: "Account", href: "/profile" },
  { label: "Best Sellers", href: "/best-sellers" },
  { label: "Mobiles", href: "/mobiles" },
  { label: "Customer Service", href: "/customer-service" },
  { label: "New Releases", href: "/new-releases" },
];

/* Single source for desktop sidebar and search dropdown */
const categories: MenuItem[] = [
  {
    label: "Electronics",
    href: "/electronics",
    children: [
      { label: "All Electronics", href: "/electronics" },
      { label: "Mobiles", href: "/mobiles" },
      { label: "Laptops & Computers", href: "/electronics/laptops" },
      { label: "Headphones & Audio", href: "/electronics/audio" },
      { label: "Cameras", href: "/electronics/cameras" },
      { label: "Wearables", href: "/electronics/wearables" },
    ],
  },
  {
    label: "Fashion",
    href: "/fashion",
    children: [
      { label: "All Fashion", href: "/fashion" },
      { label: "Men's Clothing", href: "/fashion/men" },
      { label: "Women's Clothing", href: "/fashion/women" },
      { label: "Kids' Wear", href: "/fashion/kids" },
      { label: "Footwear", href: "/fashion/footwear" },
      { label: "Bags & Accessories", href: "/fashion/accessories" },
    ],
  },
  {
    label: "Groceries",
    href: "/groceries",
    children: [
      { label: "All Groceries", href: "/groceries" },
      { label: "Fruits & Vegetables", href: "/groceries/fruits-vegetables" },
      { label: "Staples & Grains", href: "/groceries/staples" },
      { label: "Dairy & Eggs", href: "/groceries/dairy" },
      { label: "Snacks & Beverages", href: "/groceries/snacks-beverages" },
      { label: "Packaged Foods", href: "/groceries/packaged" },
    ],
  },
  {
    label: "Home Essentials",
    href: "/home-essentials",
    children: [
      { label: "All Home Essentials", href: "/home-essentials" },
      { label: "Kitchen & Dining", href: "/home-essentials/kitchen" },
      { label: "Furniture", href: "/home-essentials/furniture" },
      { label: "Home Decor", href: "/home-essentials/decor" },
      { label: "Cleaning Supplies", href: "/home-essentials/cleaning" },
      { label: "Bedding & Bath", href: "/home-essentials/bedding-bath" },
    ],
  },
];

const menuSections: MenuSection[] = [
  {
    title: "Trending",
    items: [
      { label: "Bestsellers", href: "/best-sellers" },
      { label: "New Releases", href: "/new-releases" },
    ],
  },
  { title: "Shop by Category", items: categories },
  {
    title: "Programs & Features",
    visibleCount: 3,
    items: [
      { label: "Sell on SimcoCart", href: "/sell" },
      { label: "Become an Affiliate", href: "/affiliate" },
      { label: "Careers", href: "/careers" },
      { label: "Bank & Wallet Offers", href: "/offers" },
      { label: "Clearance Store", href: "/clearance" },
    ],
  },
  {
    title: "Help & Settings",
    items: [
      { label: "Your Account", href: "/profile" },
      { label: "Customer Service", href: "/customer-service" },
      { label: "Sign in", href: "/profile" },
    ],
  },
];

/* Fallback used until the admin saves something (and if the API is down) */
export const defaultHeaderConfig: HeaderConfig = {
  logo: { src: "/assets/img/logo/logo.png", alt: "SimcoCart", width: 180, height: 49 },
  searchPlaceholder: "Search for items....",
  actions: [
    { label: "Become a Seller", href: "/sell", icon: "bag", labelFrom: "xl" },
    { label: "Wishlist", href: "/wishlist", icon: "heart", labelFrom: "lg" },
    { label: "Cart", href: "/cart", icon: "cart", labelFrom: "lg", special: "cart" },
    { label: "Login", href: "/profile", icon: "user", labelFrom: "lg", showOn: "desktop", special: "user" },
  ],
  navItems,
  categories,
  menuSections,
  drawer: {
    showSearch: true,
    showPincode: true,
    sections: [
      {
        title: "Shop in",
        layout: "list",
        items: [
          { label: "Men", href: "/fashion/men", icon: "user" },
          { label: "Women", href: "/fashion/women", icon: "user" },
          { label: "Sellers", href: "/sellers", icon: "bag" },
          { label: "Mobile Covers", href: "/mobiles", icon: "mobile" },
        ],
      },
      {
        title: "My Profile",
        layout: "tiles",
        items: [
          { label: "My Account", href: "/profile", icon: "user" },
          { label: "My Orders", href: "/orders", icon: "truck" },
          { label: "My Wallet", href: "/wallet", icon: "wallet" },
          { label: "My Wishlist", href: "/wishlist", icon: "heart" },
        ],
      },
      {
        title: "Contact us",
        layout: "links",
        items: [
          { label: "Help & Support", href: "/help-center" },
          { label: "Feedback & Suggestions", href: "/customer-service" },
        ],
      },
    ],
  },
};

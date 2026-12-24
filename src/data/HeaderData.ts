import type { HeaderConfig, MenuItem, MenuSection, NavItem } from '@/types/header';

/* Top nav bar (desktop) */
const navItems: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Categories', href: '/category' },
  { label: 'Sellers', href: '/sellers' },
  { label: 'Cart', href: '/cart' },
  { label: 'Account', href: '/profile' },
  { label: 'Best Sellers', href: '/best-sellers' },
  { label: 'Mobiles', href: '/mobiles' },
  { label: 'Customer Service', href: '/help-support' },
  { label: 'New Releases', href: '/new-releases' },
];

/* Single source for desktop sidebar and search dropdown */
const categories: MenuItem[] = [
  {
    label: 'Electronics',
    href: '/electronics',
    children: [
      { label: 'All Electronics', href: '/electronics' },
      { label: 'Mobiles', href: '/mobiles' },
      { label: 'Laptops & Computers', href: '/category/electronics/laptops' },
      { label: 'Headphones & Audio', href: '/category/electronics/audio' },
      { label: 'Cameras', href: '/category/electronics/cameras' },
      { label: 'Wearables', href: '/category/electronics/wearables' },
    ],
  },
  {
    label: 'Fashion',
    href: '/category',
    children: [
      { label: 'All Fashion', href: '/category' },
      { label: "Men's Clothing", href: '/category/men' },
      { label: "Women's Clothing", href: '/category/women' },
      { label: "Kids' Wear", href: '/category/kids' },
      { label: 'Footwear', href: '/category/footwear' },
      { label: 'Bags & Accessories', href: '/category/bags-accessories' },
    ],
  },
  {
    label: 'Groceries',
    href: '/category/groceries',
    children: [
      { label: 'All Groceries', href: '/category/groceries' },
      { label: 'Fruits & Vegetables', href: '/category/groceries/fruits-vegetables' },
      { label: 'Staples & Grains', href: '/category/groceries/staples' },
      { label: 'Dairy & Eggs', href: '/category/groceries/dairy' },
      { label: 'Snacks & Beverages', href: '/category/groceries/snacks-beverages' },
      { label: 'Packaged Foods', href: '/category/groceries/packaged' },
    ],
  },
  {
    label: 'Home Essentials',
    href: '/category/home-essentials',
    children: [
      { label: 'All Home Essentials', href: '/category/home-essentials' },
      { label: 'Kitchen & Dining', href: '/category/home-essentials/kitchen' },
      { label: 'Furniture', href: '/category/home-essentials/furniture' },
      { label: 'Home Decor', href: '/category/home-essentials/decor' },
      { label: 'Cleaning Supplies', href: '/category/home-essentials/cleaning' },
      { label: 'Bedding & Bath', href: '/category/home-essentials/bedding-bath' },
    ],
  },
];

const menuSections: MenuSection[] = [
  {
    title: 'Trending',
    items: [
      { label: 'Bestsellers', href: '/best-sellers' },
      { label: 'New Releases', href: '/new-releases' },
    ],
  },
  { title: 'Shop by Category', items: categories },
  {
    title: 'Programs & Features',
    visibleCount: 3,
    items: [
      { label: 'Sell on SimcoCart', href: '/sell' },
      { label: 'Become an Affiliate', href: '/affiliate' },
      { label: 'Careers', href: '/careers' },
      { label: 'Bank & Wallet Offers', href: '/offers' },
      { label: 'Clearance Store', href: '/clearance' },
    ],
  },
  {
    title: 'Help & Settings',
    items: [
      { label: 'Your Account', href: '/profile' },
      { label: 'Customer Service', href: '/help-support' },
      { label: 'Sign in', href: '/profile' },
    ],
  },
];

/* Fallback used until the admin saves something (and if the API is down) */
export const defaultHeaderConfig: HeaderConfig = {
  logo: { src: '/assets/img/logo/logo.png', alt: 'SimcoCart', width: 180, height: 49 },
  searchPlaceholder: 'Search for items....',
  actions: [
    { label: 'Become a Seller', href: '/sell', icon: 'bag', labelFrom: 'xl' },
    { label: 'Wishlist', href: '/wishlist', icon: 'heart', labelFrom: 'lg' },
    { label: 'Cart', href: '/cart', icon: 'cart', labelFrom: 'lg', special: 'cart' },
    {
      label: 'Login',
      href: '/profile',
      icon: 'user',
      labelFrom: 'lg',
      showOn: 'desktop',
      special: 'user',
    },
  ],
  navItems,
  categories,
  menuSections,
  drawer: {
    showSearch: true,
    showPincode: true,
    sections: [
      {
        title: 'Shop in',
        layout: 'list',
        items: [
          { label: 'Men', href: '/category/men', icon: 'user' },
          { label: 'Women', href: '/category/women', icon: 'user' },
          { label: 'Sellers', href: '/sellers', icon: 'bag' },
          { label: 'Mobile Covers', href: '/mobiles', icon: 'mobile' },
        ],
      },
      {
        title: 'My Profile',
        layout: 'tiles',
        items: [
          { label: 'My Account', href: '/profile', icon: 'user' },
          { label: 'My Orders', href: '/orders', icon: 'truck' },
          { label: 'My Wallet', href: '/wallet', icon: 'wallet' },
          { label: 'My Wishlist', href: '/wishlist', icon: 'heart' },
        ],
      },
      {
        title: 'Contact us',
        layout: 'links',
        items: [
          { label: 'Help & Support', href: '/help-support' },
          { label: 'Feedback & Suggestions', href: '/help-support' },
        ],
      },
    ],
  },
};

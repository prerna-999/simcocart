import { mobiledata } from './MobileData';
import { ElectronicsProducts } from './ElectronicsProducts';
import type { Product } from '@/components/hooks/useProductFilters';
import type { FilterConfig } from '@/components/comman/FilterPanel/FilterPanel';

// Dummy data. Replace these objects (or the get* functions) with dashboard data later.
export interface Subcategory {
  slug: string;
  name: string;
  shape: Shape;
  image: string;
  filters: string[];
  hide: string[];
}
export interface ParentCategory {
  slug: string;
  name: string;
  filters: string[];
  subcategories: Subcategory[];
  image?: string;
  brands?: string[];
  basePrice?: number;
}
type Shape =
  | 'shirt'
  | 'tee'
  | 'pants'
  | 'shorts'
  | 'dress'
  | 'kurta'
  | 'box'
  | 'phone'
  | 'laptop'
  | 'audio'
  | 'camera'
  | 'watch'
  | 'shoe'
  | 'bag'
  | 'bottle'
  | 'sofa'
  | 'blocks'
  | 'pen';

// Demo images from public/assets. Replace with dashboard image URLs later.
const dir = '/assets/img/all-images/';
const clothes = ['home/categories1.avif', 'home/categories2.avif', 'home/categories3.avif'];
const images: Partial<Record<Shape, string[]>> = {
  shirt: clothes,
  tee: clothes,
  pants: clothes,
  shorts: clothes,
  dress: clothes,
  kurta: clothes,
  box: ['home/categories.avif'],
  bottle: ['home/categories.avif'],
  phone: ['mobile/samsung.jpg'],
};
const demo = (shape: Shape, i = 0) => {
  const list = images[shape];
  if (!list) return '/assets/img/all-images/mobile/samsung.jpg';
  return dir + list[i % list.length];
};

// "image" is what the subcategory card shows: swap it for a real photo URL.
const sub = (
  slug: string,
  name: string,
  shape: Shape,
  _color: string,
  filters: string[] = [],
  hide: string[] = [],
): Subcategory => ({ slug, name, shape, image: demo(shape), filters, hide });
const bottom = ['sleeve', 'neck', 'collar'];

const dept = (
  slug: string,
  name: string,
  brands: string[],
  basePrice: number,
  subcategories: Subcategory[],
  filters: string[],
): ParentCategory => ({ slug, name, brands, basePrice, filters, subcategories });

export const categories: ParentCategory[] = [
  {
    slug: 'men',
    name: 'Men',
    filters: ['size', 'color', 'brand', 'price', 'fitShape', 'fabric', 'sleeve'],
    subcategories: [
      sub('shirts', 'Shirts', 'shirt', 'Blue', ['collar']),
      sub('t-shirts', 'T-Shirts', 'tee', 'Black', ['neck']),
      sub('jeans', 'Jeans', 'pants', 'Blue', ['waistRise'], bottom),
      sub('trousers', 'Trousers', 'pants', 'Black', ['waistRise'], bottom),
    ],
  },
  {
    slug: 'women',
    name: 'Women',
    filters: ['size', 'color', 'brand', 'price', 'style', 'fabric', 'pattern', 'occasion'],
    subcategories: [
      sub('dresses', 'Dresses', 'dress', 'Red', ['length']),
      sub('kurtis', 'Kurtis', 'kurta', 'Purple', ['sleeve']),
      sub('suits', 'Suits', 'kurta', 'Red', ['sleeve']),
      sub('tops', 'Tops', 'tee', 'Green', ['neck']),
      sub('jeans', 'Jeans', 'pants', 'Blue', ['waistRise']),
    ],
  },
  {
    slug: 'kids',
    name: 'Kids',
    filters: ['ageGroup', 'size', 'color', 'brand', 'price', 'fabric'],
    subcategories: [
      sub('t-shirts', 'T-Shirts', 'tee', 'Red', ['sleeve']),
      sub('shirts', 'Shirts', 'shirt', 'Green', ['sleeve']),
      sub('frocks', 'Frocks', 'dress', 'Purple', ['pattern']),
      sub('shorts', 'Shorts', 'shorts', 'Blue'),
    ],
  },
  dept(
    'electronics',
    'Electronics',
    ['VoltTech', 'Zentek', 'BoltX'],
    1999,
    [
      sub('mobiles', 'Mobiles', 'phone', 'Black', ['ram', 'storage']),
      sub('laptops', 'Laptops & Computers', 'laptop', 'Blue', ['ram', 'storage']),
      sub('audio', 'Headphones & Audio', 'audio', 'Red', ['connectivity']),
      sub('cameras', 'Cameras', 'camera', 'Black', ['resolution']),
      sub('wearables', 'Wearables', 'watch', 'Purple', ['connectivity']),
    ],
    ['brand', 'color', 'price'],
  ),
  dept(
    'footwear',
    'Footwear',
    ['Stride', 'Walkon', 'Roadline'],
    599,
    [
      sub('sports-shoes', 'Sports Shoes', 'shoe', 'Blue'),
      sub('casual-shoes', 'Casual Shoes', 'shoe', 'White'),
      sub('formal-shoes', 'Formal Shoes', 'shoe', 'Black'),
      sub('slippers', 'Sandals & Slippers', 'shoe', 'Red'),
    ],
    ['shoeSize', 'color', 'brand', 'price', 'material'],
  ),
  dept(
    'bags-accessories',
    'Bags & Accessories',
    ['Urbano', 'Carryon', 'Stylevo'],
    399,
    [
      sub('backpacks', 'Backpacks', 'bag', 'Blue'),
      sub('handbags', 'Handbags', 'bag', 'Red'),
      sub('watches', 'Watches', 'watch', 'Black'),
    ],
    ['color', 'brand', 'price', 'material'],
  ),
  dept(
    'groceries',
    'Groceries',
    ['Farm Fresh', 'Daily Basket', 'Organic Valley'],
    49,
    [
      sub('fruits-vegetables', 'Fruits & Vegetables', 'bag', 'Green'),
      sub('staples', 'Staples & Grains', 'box', 'Red'),
      sub('dairy', 'Dairy & Eggs', 'bottle', 'White'),
      sub('snacks-beverages', 'Snacks & Beverages', 'bottle', 'Purple'),
      sub('packaged', 'Packaged Foods', 'box', 'Blue'),
    ],
    ['brand', 'price', 'weight', 'diet'],
  ),
  dept(
    'home-essentials',
    'Home Essentials',
    ['HomeNest', 'Casa', 'Urban Living'],
    299,
    [
      sub('kitchen', 'Kitchen & Dining', 'bottle', 'Red'),
      sub('furniture', 'Furniture', 'sofa', 'Blue'),
      sub('decor', 'Home Decor', 'bottle', 'Purple'),
      sub('cleaning', 'Cleaning Supplies', 'bottle', 'Green'),
      sub('bedding-bath', 'Bedding & Bath', 'box', 'White'),
    ],
    ['color', 'brand', 'price', 'material'],
  ),
  dept(
    'toys-stationery',
    'Toys & Stationery',
    ['PlayJoy', 'BrightKids', 'Inkwell'],
    149,
    [
      sub('toys', 'Toys', 'blocks', 'Red', ['ageGroup']),
      sub('board-games', 'Board Games', 'box', 'Purple', ['ageGroup']),
      sub('stationery', 'Stationery', 'pen', 'Blue'),
    ],
    ['color', 'brand', 'price'],
  ),
  dept(
    'beauty-wellness',
    'Beauty Wellness',
    ['Glow', 'PureCare', 'Herbal Roots'],
    199,
    [
      sub('skin-care', 'Skin Care', 'bottle', 'White', ['skinType']),
      sub('hair-care', 'Hair Care', 'bottle', 'Green'),
      sub('makeup', 'Makeup', 'pen', 'Red', ['skinType']),
      sub('personal-care', 'Personal Care', 'bottle', 'Blue'),
    ],
    ['brand', 'price'],
  ),
  dept(
    'books',
    'Books',
    ['PageTurner', 'Readwell', 'Scholar House'],
    199,
    [
      sub('fiction', 'Fiction', 'box', 'Red', ['language']),
      sub('academic', 'Academic', 'box', 'Blue', ['language']),
      sub('children-books', "Children's Books", 'box', 'Green', ['language', 'ageGroup']),
    ],
    ['brand', 'price'],
  ),
  dept(
    'gift-ideas',
    'Gift Ideas',
    ['GiftCraft', 'Joybox', 'Keepsake'],
    349,
    [
      sub('gift-hampers', 'Gift Hampers', 'box', 'Purple', ['occasion']),
      sub('home-gifts', 'Home Gifts', 'bottle', 'Green', ['occasion']),
      sub('personalised', 'Personalised Gifts', 'box', 'Red', ['occasion']),
    ],
    ['color', 'brand', 'price'],
  ),
];

// Parent category card images (demo). Replace with dashboard URLs later.
const parentImages: Record<string, string> = {
  men: 'home/categories3.avif',
  women: 'home/categories1.avif',
  kids: 'home/categories2.avif',
  groceries: 'home/categories.avif',
  electronics: 'mobile/samsung.jpg',
};
categories.forEach((c) => {
  c.image = dir + (parentImages[c.slug] ?? 'home/combo1.webp');
});

const options: Record<string, { label: string; values: string[] }> = {
  size: { label: 'Size', values: ['S', 'M', 'L', 'XL'] },
  color: { label: 'Color', values: ['Black', 'Blue', 'Red', 'White', 'Green', 'Purple'] },
  brand: { label: 'Brand', values: ['Urbano', 'Roadline', 'Stylevo', 'Cotton Club'] },
  price: { label: 'Price', values: [] },
  fitShape: { label: 'Fit', values: ['Slim', 'Regular', 'Relaxed'] },
  fabric: { label: 'Fabric', values: ['Cotton', 'Denim', 'Linen', 'Polyester'] },
  sleeve: { label: 'Sleeve Type', values: ['Half Sleeve', 'Full Sleeve', 'Sleeveless'] },
  style: { label: 'Style', values: ['Casual', 'Ethnic', 'Western'] },
  pattern: { label: 'Pattern', values: ['Solid', 'Printed', 'Striped'] },
  occasion: { label: 'Occasion', values: ['Daily', 'Party', 'Office', 'Festive'] },
  ageGroup: { label: 'Age Group', values: ['2-4 Years', '5-7 Years', '8-10 Years', '11-13 Years'] },
  collar: { label: 'Collar', values: ['Spread', 'Button Down', 'Mandarin'] },
  neck: { label: 'Neck', values: ['Round', 'V-Neck', 'Polo'] },
  waistRise: { label: 'Waist Rise', values: ['Low Rise', 'Mid Rise', 'High Rise'] },
  ram: { label: 'RAM', values: ['4 GB', '8 GB', '16 GB'] },
  storage: { label: 'Storage', values: ['64 GB', '128 GB', '256 GB'] },
  connectivity: { label: 'Connectivity', values: ['Bluetooth', 'Wired', 'Wi-Fi'] },
  resolution: { label: 'Resolution', values: ['12 MP', '24 MP', '48 MP'] },
  shoeSize: { label: 'Size (UK)', values: ['6', '7', '8', '9'] },
  material: { label: 'Material', values: ['Synthetic', 'Leather', 'Fabric'] },
  weight: { label: 'Pack Size', values: ['250 g', '500 g', '1 kg'] },
  diet: { label: 'Preference', values: ['Organic', 'Regular', 'Sugar Free'] },
  skinType: { label: 'Skin Type', values: ['All', 'Dry', 'Oily'] },
  language: { label: 'Language', values: ['English', 'Hindi', 'Punjabi'] },
  length: { label: 'Length', values: ['Mini', 'Midi', 'Maxi'] },
};

const keysFor = (parent: ParentCategory, item: Subcategory) =>
  [...new Set([...parent.filters, ...item.filters])].filter((key) => !item.hide.includes(key));

export function getCategory(parentSlug: string, subSlug: string) {
  const parent = categories.find((c) => c.slug === parentSlug);
  const item = parent?.subcategories.find((s) => s.slug === subSlug);
  return parent && item ? { parent, item } : undefined;
}

export function getFilters(parent: ParentCategory, item: Subcategory): FilterConfig[] {
  const rating: FilterConfig = {
    key: 'rating',
    label: 'Rating',
    type: 'checkbox',
    options: [
      { value: '4', label: '4★ & above' },
      { value: '3', label: '3★ & above' },
    ],
  };
  return [
    ...keysFor(parent, item).map((key): FilterConfig => ({
      key,
      label: options[key].label,
      type: key === 'price' ? 'range' : 'checkbox',
    })),
    rating,
  ];
}

// Dummy delivery and seller location data for testing filters and sorting.
const logistics = [
  {
    delivery: { minutes: 20, quick: true, sameDay: true },
    sellerCity: 'Chandigarh',
    sellerArea: 'Sector 17',
    sellerPincode: '160017',
  },
  {
    delivery: { minutes: 45, sameDay: true },
    sellerCity: 'Chandigarh',
    sellerArea: 'Sector 22',
    sellerPincode: '160022',
  },
  {
    delivery: { minutes: 120, sameDay: true },
    sellerCity: 'Mohali',
    sellerArea: 'Phase 7',
    sellerPincode: '160062',
  },
  {
    delivery: { minutes: 2880 },
    sellerCity: 'Ludhiana',
    sellerArea: 'Model Town',
    sellerPincode: '141002',
  },
];

export const categoryProducts: Product[] = categories.flatMap((parent) =>
  parent.subcategories.flatMap((item) =>
    Array.from({ length: 8 }, (_, i) => {
      const values = (key: string) => (key === 'brand' && parent.brands) || options[key].values;
      const attributes: Record<string, string> = Object.fromEntries(
        keysFor(parent, item)
          .filter((key) => key !== 'price')
          .map((key, k) => [key, values(key)[(i + Math.floor(i / 3) * k) % values(key).length]]),
      );
      if (item.shape === 'pants' && (parent.slug === 'men' || parent.slug === 'women'))
        attributes.fabric =
          i % 2 && item.slug !== 'jeans' ? 'Linen' : item.slug === 'jeans' ? 'Denim' : 'Cotton';
      const slug = `${parent.slug}-${item.slug}-${i + 1}`;
      const price =
        (parent.basePrice ?? (parent.slug === 'kids' ? 299 : 499)) +
        i * Math.round((parent.basePrice ?? 440) / 4);
      return {
        ...attributes,
        id: slug,
        slug,
        price,
        mrp: Math.round(price * (1.25 + (i % 3) * 0.15)),
        title: [attributes.brand, parent.brands ? '' : parent.name, attributes.color, item.name]
          .filter(Boolean)
          .join(' '),
        category: item.name,
        department: parent.slug,
        ...(parent.brands ? {} : { gender: parent.slug }),
        imageUrl: demo(item.shape, i),
        rating: 3 + (i % 3),
        reviewCount: 12 + i * 9,
        sellerName: 'Simcocart Store',
        ...logistics[i % logistics.length],
      };
    }),
  ),
);

const existing: Record<string, Product[]> = {
  Mobiles: mobiledata,
  'Headphones & Audio': ElectronicsProducts.filter((p) =>
    ['Earbuds', 'Speakers'].includes(p.category),
  ),
  Wearables: ElectronicsProducts.filter((p) => p.category === 'Smartwatches'),
};

export const getProducts = (parentSlug: string, subName: string) =>
  parentSlug === 'electronics' && existing[subName]?.length
    ? existing[subName]
    : categoryProducts.filter((p) => p.department === parentSlug && p.category === subName);

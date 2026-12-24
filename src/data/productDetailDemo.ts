import type { Product } from '@/components/hooks/useProductFilters';

const legacyParents: Record<string, string> = {
  suits: 'women',
  shirts: 'men',
  't shirts': 'men',
  't-shirts': 'men',
  slippers: 'footwear',
  mobiles: 'electronics',
  earbuds: 'electronics',
  smartwatches: 'electronics',
  speakers: 'electronics',
  'power banks': 'electronics',
};
export const parentOf = (p: Product) =>
  p.department ?? legacyParents[p.category.toLowerCase()] ?? p.category.toLowerCase();

type Kind = 'footwear' | 'clothing' | 'mobile' | 'electronics' | 'grocery' | 'beauty' | 'other';
export function kindOf(p: Product): Kind {
  const c = p.category.toLowerCase();
  const parent = parentOf(p);
  if (parent === 'footwear' || /shoe|slipper|sandal|sneaker/.test(c)) return 'footwear';
  if (c === 'mobiles') return 'mobile';
  if (
    ['men', 'women', 'kids'].includes(parent) &&
    /shirt|suit|jean|trouser|pant|short|dress|frock|kurt|top|skirt|wear|jacket|clothing/.test(c)
  )
    return 'clothing';
  if (parent === 'electronics') return 'electronics';
  if (parent === 'groceries') return 'grocery';
  return parent === 'beauty-wellness' ? 'beauty' : 'other';
}

// Spec rows come from the product's own fields, so nothing is claimed that the data does not say.
const fields: Partial<Record<Kind, [string, string][]>> = {
  clothing: [
    ['fabric', 'Fabric'],
    ['fitShape', 'Fit'],
    ['sleeve', 'Sleeve'],
    ['neck', 'Neck'],
    ['collar', 'Collar'],
    ['pattern', 'Pattern'],
    ['occasion', 'Occasion'],
  ],
  footwear: [
    ['material', 'Material'],
    ['occasion', 'Occasion'],
    ['style', 'Style'],
  ],
  mobile: [
    ['ram', 'RAM'],
    ['storage', 'Storage'],
    ['color', 'Colour'],
  ],
  electronics: [
    ['ram', 'RAM'],
    ['storage', 'Storage'],
    ['connectivity', 'Connectivity'],
    ['resolution', 'Resolution'],
    ['color', 'Colour'],
  ],
  grocery: [
    ['weight', 'Pack size'],
    ['diet', 'Preference'],
  ],
  beauty: [['skinType', 'Skin type']],
};
const about: Record<Kind, string[]> = {
  clothing: ['Check the size chart before ordering', 'Follow the wash care label'],
  footwear: ['Measure your foot and check the size chart', 'Wipe clean and dry in shade'],
  mobile: ['Choose RAM, storage and colour before ordering', 'Check the box contents on delivery'],
  electronics: [
    'Read the user manual before first use',
    'Keep away from water unless rated for it',
  ],
  grocery: ['Store in a cool, dry place', 'Check the best-before date on the pack'],
  beauty: ['Do a patch test before first use', 'Check the ingredients and expiry on the pack'],
  other: ['Check the selected options before ordering'],
};

export function getDemoDetails(product: Product) {
  const kind = kindOf(product);
  const data = product as unknown as Record<string, unknown>;
  const specifications = [
    ['brand', 'Brand'],
    ...(fields[kind] ?? [
      ['material', 'Material'],
      ['color', 'Colour'],
      ['language', 'Language'],
    ]),
  ].flatMap(([key, label]) => (data[key] ? [{ label, value: String(data[key]) }] : []));
  specifications.push({ label: 'Category', value: product.category });
  return {
    mrp: Math.round(product.price * 1.3),
    reviewCount: 1052,
    sellerName: 'Demo Retail',
    sellerRating: 4.3,
    images: product.imageUrl ? [product.imageUrl] : [],
    demoDelivery: true,
    description: product.title + ' from the ' + product.category + ' range.',
    specifications,
    highlights: about[kind],
    details: [
      {
        title: 'Product details',
        rows: [
          { label: 'Item', value: product.title },
          { label: 'Department', value: parentOf(product) },
        ],
      },
    ],
    ratingBreakdown: [61, 16, 12, 4, 7],
    reviews: [
      { name: 'Demo User 1', rating: 5, comment: 'Quality achhi hai.' },
      { name: 'Demo User 2', rating: 4, comment: 'Value for money product.' },
    ],
  };
}

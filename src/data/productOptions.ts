import type { Product } from '@/components/hooks/useProductFilters';

// price = extra amount added to the base price. stock: 0 = sold out.
export interface VariantOption {
  value: string;
  price?: number;
  stock?: number;
  image?: string;
  swatch?: string;
}
export interface VariantGroup {
  label: string;
  options: VariantOption[];
}

interface DashboardFields {
  options?: VariantGroup[]; // send this from the dashboard
  colors?: { name: string; images?: string[] }[];
  variants?: { label: string; options: string[] }[];
}

const swatches: Record<string, string> = {
  Black: '#222222',
  Blue: '#4F7CE1',
  Red: '#F25C62',
  White: '#ffffff',
  Green: '#4d9a70',
  Purple: '#7970BC',
  Silver: '#c8c8cc',
  Brown: '#8b5a3c',
};

const group = (label: string, values: string[], extra: number[] = []): VariantGroup => ({
  label,
  options: values.map((value, i) => ({ value, price: extra[i] ?? 0 })),
});
const colour = (
  values = ['Black', 'Blue', 'White'],
  own?: unknown,
  label = 'Colour',
): VariantGroup => {
  const list = typeof own === 'string' && !values.includes(own) ? [own, ...values] : values;
  return { label, options: list.map((value) => ({ value, swatch: swatches[value] })) };
};
// Mobiles/laptops: the product's own value is the base, the next one costs more
const memory = (label: string, own: unknown, fallback: number, extra: number): VariantGroup => {
  const base = parseInt(String(own ?? ''), 10) || fallback;
  return group(label, [base + ' GB', base * 2 + ' GB'], [0, extra]);
};
const sizes = () => {
  const g = group('Size', ['XS', 'S', 'M', 'L', 'XL', 'XXL'], [0, 0, 0, 0, 0, 100]);
  g.options[5].stock = 0; // demo: sold out size
  return g;
};

// DUMMY rules, used only when a local product has no options of its own
function demoGroups(p: Product): VariantGroup[] {
  const c = p.category.toLowerCase();
  const d = String(p.department ?? '');
  const half = Math.round(p.price * 0.8);
  const pack = (values: string[]) => [group('Pack Size', values, [0, half, half * 3])];

  if (c === 'mobiles')
    return [colour(), memory('RAM', p.ram, 8, 3000), memory('Storage', p.storage, 128, 5000)];
  if (c.startsWith('laptops'))
    return [
      memory('RAM', p.ram, 8, 4000),
      memory('Storage', p.storage, 256, 6000),
      colour(['Silver', 'Black'], p.color),
    ];
  if (c === 'cameras') return [group('Model', ['Body Only', 'With Lens Kit'], [0, 6000])];
  if (/audio|earbuds|speakers|wearables|smartwatches/.test(c)) return [colour(undefined, p.color)];

  if (d === 'footwear' || /shoe|slipper|sandal|sneaker/.test(c))
    return [group('Size (UK)', ['6', '7', '8', '9']), colour(['Black', 'Brown', 'White'], p.color)];
  if (c === 'power banks') return [colour(['Black', 'Blue', 'White'], p.color)];
  if (d === 'kids')
    return [
      group('Age Group', ['2-4 Years', '5-7 Years', '8-10 Years']),
      colour(['Red', 'Blue', 'Green'], p.color),
    ];
  if (d === 'men' || d === 'women' || /suits|shirts|t shirts/.test(c))
    return [
      sizes(),
      colour(undefined, p.color),
      ...(p.fitShape ? [group('Fit', ['Slim', 'Regular', 'Relaxed'])] : []),
    ];

  if (d === 'groceries') {
    if (c.startsWith('fruits'))
      return [group('Weight', ['500 g', '1 kg', '2 kg'], [0, half, half * 3])];
    if (/dairy|beverages/.test(c)) return pack(['500 ml', '1 L', '2 L']);
    return pack(['250 g', '500 g', '1 kg']);
  }

  if (c === 'furniture')
    return [
      group('Material', ['Engineered Wood', 'Solid Wood'], [0, 2500]),
      colour(['Brown', 'White'], p.color),
      group('Dimensions', ['120 x 60 cm', '180 x 90 cm'], [0, 1800]),
    ];
  if (c.startsWith('bedding'))
    return [
      group('Size', ['Single', 'Double', 'King'], [0, 300, 600]),
      colour(['White', 'Blue'], p.color),
    ];
  if (c.startsWith('kitchen'))
    return [
      group('Material', ['Steel', 'Glass'], [0, 150]),
      group('Size', ['Small', 'Large'], [0, 200]),
    ];
  if (c === 'home decor')
    return [
      colour(undefined, p.color),
      group('Dimensions', ['20 x 20 cm', '30 x 45 cm'], [0, 250]),
    ];
  if (c.startsWith('cleaning')) return pack(['500 ml', '1 L', '2 L']);

  if (c === 'watches') return [colour(['Black', 'Brown'], p.color, 'Strap Colour')];
  if (d === 'bags-accessories')
    return [
      colour(['Black', 'Blue', 'Brown'], p.color),
      group('Material', ['Fabric', 'Leather'], [0, 500]),
    ];
  if (d === 'books') return [group('Format', ['Paperback', 'Hardcover'], [0, 150])];
  if (c === 'makeup')
    return [
      group('Shade', ['Nude', 'Coral', 'Rose']),
      group('Net Weight', ['4 g', '8 g'], [0, half]),
    ];
  if (d === 'beauty-wellness') return [group('Volume', ['100 ml', '200 ml'], [0, half])];
  return []; // toys, stationery, gifts: quantity only
}

export function getVariantGroups(p: Product, demo: boolean): VariantGroup[] {
  const { options, colors, variants } = p as Product & DashboardFields;
  const own = options ?? [
    ...(colors?.length
      ? [{ label: 'Colour', options: colors.map((c) => ({ value: c.name, image: c.images?.[0] })) }]
      : []),
    ...(variants ?? []).map((v) => group(v.label, v.options)),
  ];
  return (own.length || !demo ? own : demoGroups(p)).filter((g) => g.options.length);
}

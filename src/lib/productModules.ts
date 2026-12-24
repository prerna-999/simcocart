export type ProductModule = {
  id: string;
  title: string;
  icon: string;
  heading: string;
  description: string;
  rows: string[][];
  note: string; // rows[0] = table header
};

export const DEFAULT_MODULES: ProductModule[] = [
  {
    id: 'return',
    title: '10 days Return & Exchange',
    icon: 'return',
    heading: '10 days Return & Exchange',
    description: '',
    note: 'Keep the item in its original condition and packaging along with MRP tag and accessories for a successful pick-up.',
    rows: [
      ['Return Reason', 'Return Period', 'Return Policy'],
      [
        'Size too small, Size too large',
        '10 days from delivery',
        'Exchange with a different size or colour',
      ],
      ['Any other reason', '10 days from delivery', 'Full refund'],
    ],
  },
  {
    id: 'delivery',
    title: 'Free Delivery',
    icon: 'truck',
    heading: 'Free Delivery',
    description: 'Eligible orders are delivered free. Delivery date depends on your pincode.',
    note: '',
    rows: [],
  },
  {
    id: 'brand',
    title: 'Top Brand',
    icon: 'trophy',
    heading: 'Top Brand',
    description: 'This brand is rated highly by SimcoCart shoppers for quality and service.',
    note: '',
    rows: [],
  },
  {
    id: 'delivered',
    title: 'Simcocart Delivered',
    icon: 'package',
    heading: 'SimcoCart Delivered',
    description:
      'SimcoCart packs and delivers this order, with tracking from dispatch to doorstep.',
    note: '',
    rows: [],
  },
  {
    id: 'secure',
    title: 'Secure transaction',
    icon: 'lock',
    heading: 'Secure Transaction',
    description: 'Your payment details are encrypted and are not shared with sellers.',
    note: '',
    rows: [],
  },
];

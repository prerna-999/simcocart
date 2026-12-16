import type { Product } from '@/components/hooks/useProductFilters';

// DUMMY DATA for layout preview only. Remove before going live.
const clothing = ['suits', 'shirts', 't-shirts', 'slippers'];

export function getDemoDetails(product: Product) {
  const images = product.imageUrl ? Array(5).fill(product.imageUrl) : [];
  const isClothing = clothing.includes(product.category.toLowerCase());
  const rows = (pairs: string[][]) => pairs.map(([label, value]) => ({ label, value }));

  return {
    mrp: Math.round(product.price * 1.3),
    reviewCount: 1052,
    sellerName: 'Demo Retail',
    sellerRating: 4.3,
    colors: [['Original', 'none'], ['Rose', 'hue-rotate(140deg)'], ['Olive', 'hue-rotate(240deg)'], ['Grey', 'grayscale(1)']]
      .map(([name, filter]) => ({ name, filter, images })),
    variants: [isClothing
      ? { label: 'Size', options: ['S', 'M', 'L', 'XL', '2XL'] }
      : { label: 'Pack', options: ['Pack of 1', 'Pack of 2'] }],
    offers: [
      { title: 'Cashback', text: 'Upto ₹17.00 cashback as wallet balance when you pay using selected wallets', count: 1 },
      { title: 'Bank Offer', text: 'Upto ₹2,500.00 discount on select Credit Cards and partner bank EMI payments', count: 41 },
      { title: 'Partner Offers', text: 'Get GST invoice and save up to 18% on business purchases', count: 1 },
    ],
    demoDelivery: true,
    services: ['10 days Return & Exchange', 'Free Delivery', 'Top Brand', 'Simcocart Delivered', 'Secure transaction'],
    specifications: rows([['Brand', String(product.brand ?? 'Demo Brand')], ['Category', product.category], ['Style', 'Modern'], ['Country of Origin', 'India']]),
    highlights: ['Comfortable for all day use', 'Quality checked material', 'Easy to clean and maintain', 'Designed for daily use'],
    details: [
      { title: 'Style', rows: rows([['Pattern', 'Solid'], ['Season', 'All season'], ['Occasion', 'Casual']]) },
      { title: 'Item details', rows: rows([['Model Name', 'DEMO-88'], ['Item Weight', '180 g'], ['Manufacturer', 'Demo Industries, India']]) },
    ],
    ratingBreakdown: [61, 16, 12, 4, 7],
    reviews: [
      { name: 'Demo User 1', rating: 5, comment: 'Quality achhi hai, fit bhi sahi hai.' },
      { name: 'Demo User 2', rating: 4, comment: 'Value for money product.' },
    ],
  };
}

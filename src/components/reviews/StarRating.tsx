export default function StarRating({ value }: { value: number }) {
  const filled = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span className="product-detail-review-stars" role="img" aria-label={value + ' out of 5 stars'}>
      {'★'.repeat(filled)}{'☆'.repeat(5 - filled)}
    </span>
  );
}

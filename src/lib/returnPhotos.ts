// Demo storage. Upload to object storage (S3/Cloudinary) via the backend later.
const KEY = 'simcocart_return_photos';
const FULL = 'Could not save photos on this device. Remove a photo or try smaller images.';

function readAll(): Record<string, string[]> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
}
export const readReturnPhotos = (requestId: string): string[] => readAll()[requestId] ?? [];
export function saveReturnPhotos(requestId: string, photos: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [requestId]: photos }));
  } catch {
    throw new Error(FULL);
  }
}

export async function compressImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Use a JPEG, PNG or WebP image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Each photo must be 5 MB or smaller.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not process this image.');
    for (let side = 800; side >= 200; side -= 150) {
      const scale = Math.min(1, side / Math.max(img.width, img.height));
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', 0.7);
      if (data.length <= 200_000) return data; // about 150 KB of image data
    }
    throw new Error('This photo is too detailed. Try a smaller one.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

import type { PostOffice } from 'india-pincode/browser';

export type PostalArea = Pick<
  PostOffice,
  'pincode' | 'area' | 'district' | 'state' | 'latitude' | 'longitude'
>;

export function isPostalArea(value: unknown): value is PostalArea {
  if (!value || typeof value !== 'object') return false;
  const p = value as PostalArea;
  return (
    [p.pincode, p.area, p.district, p.state].every((v) => typeof v === 'string' && v.trim()) &&
    (p.latitude === null || (Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90)) &&
    (p.longitude === null || (Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180))
  );
}

let worker: Worker | undefined;

export function lookupAreas(pincode: string, signal: AbortSignal): Promise<PostalArea[]> {
  return new Promise((resolve, reject) => {
    const source = (worker ??= new Worker(new URL('./postalAreas.worker.ts', import.meta.url)));
    const cleanup = () => {
      clearTimeout(timer);
      source.removeEventListener('message', receive);
      source.removeEventListener('error', fail);
      signal.removeEventListener('abort', cancel);
    };
    const cancel = () => {
      cleanup();
      reject(new Error('Lookup cancelled'));
    };
    const fail = () => {
      cleanup();
      source.terminate();
      if (worker === source) worker = undefined;
      reject(new Error('Directory unavailable'));
    };
    const receive = ({ data }: MessageEvent) => {
      if (data.pincode !== pincode) return;
      if (data.failed || !Array.isArray(data.matches)) return fail();
      cleanup();
      resolve(data.matches);
    };
    const timer = setTimeout(fail, 20000);
    source.addEventListener('message', receive);
    source.addEventListener('error', fail);
    signal.addEventListener('abort', cancel, { once: true });
    source.postMessage(pincode);
  });
}

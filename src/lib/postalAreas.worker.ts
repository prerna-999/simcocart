import type { PostalArea } from './postalAreas';
import { getIndiaPincode } from 'india-pincode/browser';

// Parse and index the directory off the UI thread, once per page session.
let directory: ReturnType<typeof getIndiaPincode> | undefined;

async function loadDirectory() {
  try {
    return await getIndiaPincode('/assets/data/india-pincode-2.5.9.json.gz');
  } catch {
    return getIndiaPincode(
      'https://cdn.jsdelivr.net/npm/india-pincode@2.5.9/data/pincodes.json.gz',
    );
  }
}

self.onmessage = async ({ data: pincode }: MessageEvent<string>) => {
  try {
    directory ??= loadDirectory();
    const index = await directory;
    const result = index.getByPincode(pincode, { limit: Number.MAX_SAFE_INTEGER });
    const areas = new Map<string, PostalArea>();
    for (const office of result.data?.data ?? []) {
      const { area, district, state, latitude, longitude } = office;
      const key = JSON.stringify([area, district, state]).toLowerCase();
      if (!areas.has(key) || (latitude != null && longitude != null)) {
        areas.set(key, { pincode, area, district, state, latitude, longitude });
      }
    }
    const matches = [...areas.values()].sort((a, b) => a.area.localeCompare(b.area));
    self.postMessage({ pincode, matches });
  } catch {
    self.postMessage({ pincode, failed: true });
  }
};

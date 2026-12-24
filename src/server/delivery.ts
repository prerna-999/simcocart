type Point = { latitude: number; longitude: number };
type Store = Point & {
  available: boolean;
  preparationMinutes: number;
  maxDistanceMeters?: number;
};
type Component = { long_name: string; short_name: string; types: string[] };
type Place = {
  partial_match?: boolean;
  address_components: Component[];
  geometry: { location: { lat: number; lng: number } };
};
type Route = {
  originIndex: number;
  status?: { code?: number };
  condition: string;
  distanceMeters?: number;
  duration?: string;
};

function validPoint(p: Point) {
  return (
    Number.isFinite(p.latitude) &&
    Math.abs(p.latitude) <= 90 &&
    Number.isFinite(p.longitude) &&
    Math.abs(p.longitude) <= 180
  );
}

async function json(url: URL | string, init: RequestInit) {
  const response = await fetch(url, { ...init, cache: "no-store" });
  if (!response.ok) throw new Error("Delivery provider unavailable");
  return response.json();
}

async function geocode(pin: string, key: string, signal: AbortSignal) {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("components", "postal_code:" + pin + "|country:IN");
  url.searchParams.set("key", key);
  const data = await json(url, { signal });
  if (data.status === "ZERO_RESULTS") return null;
  if (data.status !== "OK") throw new Error("Geocoding failed");
  const place = (data.results as Place[]).find(
    (p) =>
      !p.partial_match &&
      p.address_components.some(
        (c) => c.types.includes("postal_code") && c.long_name === pin,
      ) &&
      p.address_components.some(
        (c) => c.types.includes("country") && c.short_name === "IN",
      ),
  );
  if (!place) return null;
  const { lat, lng } = place.geometry.location;
  const point = { latitude: lat, longitude: lng };
  if (!validPoint(point)) throw new Error("Invalid destination");
  const names = [
    "locality",
    "postal_town",
    "administrative_area_level_3",
    "administrative_area_level_2",
  ];
  const city = names
    .map(
      (type) =>
        place.address_components.find((c) => c.types.includes(type))?.long_name,
    )
    .find(Boolean);
  return { point, location: city ? city + ", " + pin : pin };
}

async function storesFor(
  endpoint: string,
  pin: string,
  point: Point,
  signal: AbortSignal,
) {
  const url = new URL(endpoint);
  url.searchParams.set("pincode", pin);
  url.searchParams.set("latitude", String(point.latitude));
  url.searchParams.set("longitude", String(point.longitude));
  const token = process.env.STORES_API_TOKEN;
  const data = await json(url, {
    signal,
    headers: token ? { Authorization: "Bearer " + token } : {},
  });
  const stores: Store[] = Array.isArray(data) ? data : data.stores;
  if (!Array.isArray(stores)) throw new Error("Invalid store list");
  return stores.filter((s) => {
    if (s.available === false) return false;
    if (
      s.available !== true ||
      !validPoint(s) ||
      !Number.isFinite(s.preparationMinutes) ||
      s.preparationMinutes < 0 ||
      (s.maxDistanceMeters !== undefined &&
        (!Number.isFinite(s.maxDistanceMeters) || s.maxDistanceMeters < 0))
    ) {
      throw new Error("Invalid store data");
    }
    return true;
  });
}

function waypoint({ latitude, longitude }: Point) {
  return { waypoint: { location: { latLng: { latitude, longitude } } } };
}

export async function getDelivery(pin: string, key: string, endpoint: string) {
  const signal = AbortSignal.timeout(10000);
  const destination = await geocode(pin, key, signal);
  if (!destination) return { available: false, location: pin };
  const { location, point } = destination;
  const stores = await storesFor(endpoint, pin, point, signal);
  let best: { distanceMeters: number; minutes: number } | undefined;
  // Matrix rows can arrive out of order. Index within each batch of origins.
  for (let i = 0; i < stores.length; i += 100) {
    const batch = stores.slice(i, i + 100);
    const rows: Route[] = await json(
      "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix",
      {
        signal,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask":
            "originIndex,status,condition,distanceMeters,duration",
        },
        body: JSON.stringify({
          origins: batch.map(waypoint),
          destinations: [waypoint(point)],
          travelMode: "DRIVE",
          routingPreference: "TRAFFIC_AWARE",
        }),
      },
    );
    if (
      !Array.isArray(rows) ||
      rows.length !== batch.length ||
      new Set(rows.map((row) => row.originIndex)).size !== batch.length
    )
      throw new Error("Incomplete matrix");
    for (const row of rows) {
      const store = batch[row.originIndex];
      if (!store || row.status?.code) throw new Error("Route lookup failed");
      if (row.condition === "ROUTE_NOT_FOUND") continue;
      const { distanceMeters, duration } = row;
      if (
        row.condition !== "ROUTE_EXISTS" ||
        typeof distanceMeters !== "number" ||
        !Number.isFinite(distanceMeters) ||
        distanceMeters < 0 ||
        !duration ||
        !/^\d+(\.\d+)?s$/.test(duration)
      ) {
        throw new Error("Invalid route");
      }
      if (distanceMeters > (store.maxDistanceMeters ?? Infinity)) continue;
      const minutes = Math.ceil(
        Number(duration.slice(0, -1)) / 60 + store.preparationMinutes,
      );
      if (
        !best ||
        distanceMeters < best.distanceMeters ||
        (distanceMeters === best.distanceMeters && minutes < best.minutes)
      )
        best = { distanceMeters, minutes };
    }
  }
  return best
    ? { available: true, location, ...best }
    : { available: false, location };
}
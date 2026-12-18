import { useEffect, useState } from "react";
import { PINCODE_REGEX } from "@/lib/Header";
import type { PostalArea } from "@/lib/postalAreas";
import { usePincode } from "./useHeaderState";

const endpoint = process.env.NEXT_PUBLIC_DELIVERY_ESTIMATE_URL?.trim();

type Estimate = {
  key: string;
  label: string;
  location?: string;
};

// The delivery service selects an eligible store and computes the full ETA.
async function fetchEstimate(key: string, signal: AbortSignal): Promise<Estimate> {
  const url = new URL(key);
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Delivery lookup failed");
  const { available, minutes, location } = await response.json();
  const place = typeof location === "string" ? location.trim() : undefined;
  if (available === false) return { key, location: place, label: "Delivery unavailable" };
  if (available !== true || !Number.isFinite(minutes) || minutes < 0) {
    throw new Error("Invalid delivery estimate");
  }
  const rounded = Math.ceil(minutes);
  const label = rounded === 0 ? "Delivery now to" : rounded + (rounded === 1 ? " Min Delivery to" : " Mins Delivery to");
  return { key, location: place, label };
}

function requestUrl(pincode: string, area?: PostalArea) {
  if (!endpoint || !pincode || typeof window === "undefined") return "";
  let url: URL;
  try { url = new URL(endpoint, window.location.origin); } catch { return ""; }
  url.searchParams.set("pincode", pincode);
  if (area) {
    url.searchParams.set("area", area.area);
    url.searchParams.set("district", area.district);
    url.searchParams.set("state", area.state);
    if (area.latitude != null && area.longitude != null) {
      url.searchParams.set("latitude", String(area.latitude));
      url.searchParams.set("longitude", String(area.longitude));
    }
  }
  return url.href;
}

export function useDelivery(addressPin?: string) {
  const { pincode: saved, area, setPincode: save } = usePincode();
  const pincode = PINCODE_REGEX.test(addressPin ?? saved) ? (addressPin ?? saved) : "";
  const [revision, setRevision] = useState(0);
  const [estimate, setEstimate] = useState<Estimate>();

  const key = requestUrl(pincode, addressPin === undefined ? area : undefined);
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    setEstimate(undefined);
    fetchEstimate(key, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setEstimate(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setEstimate({ key, label: "Couldn’t check delivery" });
      });
    return () => controller.abort();
  }, [key, revision]);

  const current = estimate?.key === key ? estimate : undefined;
  const pending = key ? "Checking delivery…" : "Check Delivery Time";
  return {
    pincode,
    area,
    selectArea(value: PostalArea) {
      setRevision(n => n + 1);
      save(value.pincode, value);
    },
    label: pincode ? current?.label ?? pending : "Check Delivery Time",
    location: area ? [area.area, pincode].join(", ") : current?.location || pincode || "Select Your Location",
  };
}

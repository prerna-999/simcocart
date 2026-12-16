import { isPostalArea, type PostalArea } from "@/lib/postalAreas";
import { createContext, useContext, useEffect, useState } from "react";
import { defaultHeaderConfig } from "@/data/HeaderData";
import type { HeaderConfig } from "@/types/header";
import { PINCODE_KEY, readCart, readUserName } from "@/lib/Header";

export const CartContext = createContext<ReturnType<typeof readCart>>([]);
export const useCart = () => useContext(CartContext);

export const useCartState = () => {
  const [cart, setCart] = useState<ReturnType<typeof readCart>>([]);
  useEffect(() => {
    const sync = () => setCart(readCart());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("cart-updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("cart-updated", sync);
    };
  }, []);
  return cart;
};

export const useCartCount = () => useCart().reduce((total, item) => total + item.qty, 0);

const AREA_KEY = PINCODE_KEY + "_area";

export const usePincode = () => {
  const [selection, setSelection] = useState<{ pincode: string; area?: PostalArea }>();
  useEffect(() => {
    const sync = (event?: Event) => {
      if (event instanceof StorageEvent && event.key && ![PINCODE_KEY, AREA_KEY].includes(event.key)) return;
      if (event instanceof CustomEvent && isPostalArea(event.detail)) {
        setSelection({ pincode: event.detail.pincode, area: event.detail });
        return;
      }
      try {
        const pincode = localStorage.getItem(PINCODE_KEY) || "";
        let area: unknown;
        try { area = JSON.parse(localStorage.getItem(AREA_KEY) || "null"); } catch { /* Keep legacy PIN. */ }
        setSelection({ pincode, area: isPostalArea(area) && area.pincode === pincode ? area : undefined });
      } catch { setSelection(current => current ?? { pincode: "" }); }
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pincode-updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pincode-updated", sync);
    };
  }, []);

  const setPincode = (pincode: string, area?: PostalArea) => {
    try {
      localStorage.setItem(PINCODE_KEY, pincode);
      if (area) localStorage.setItem(AREA_KEY, JSON.stringify(area));
      else localStorage.removeItem(AREA_KEY);
    } catch { /* The event also works without storage. */ }
    setSelection({ pincode, area });
    window.dispatchEvent(new CustomEvent("pincode-updated", { detail: area }));
  };
  return { pincode: selection?.pincode ?? "", area: selection?.area, ready: !!selection, setPincode };
};

export const useUser = () => {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    const sync = () => setName(readUserName());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("user-updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("user-updated", sync);
    };
  }, []);
  return name;
};

/* Header config from the admin dashboard; defaults render first, API result replaces them */
export const useHeaderConfig = () => {
  const [config, setConfig] = useState<HeaderConfig>(defaultHeaderConfig);
  useEffect(() => {
    let alive = true;
    fetch("/api/header-config")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => alive && data && setConfig(data))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return config;
};

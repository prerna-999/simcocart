"use client";
import Image from "next/image";
import Link from "next/link";
import PincodeSelector from "./PincodeSelector";
import type { useDelivery } from "@/components/hooks/useDelivery";
import ProductSearch from "./ProductSearch";
import { FiX } from "react-icons/fi";
import { HeaderIcon } from "@/lib/headerIcons";
import { useUser } from "@/components/hooks/useHeaderState";
import type { HeaderConfig } from "@/types/header";
import { accountHref } from "@/lib/redirect";
import { useLoginHref } from "@/components/hooks/useLoginHref";

interface MobileMenuProps {
  delivery?: ReturnType<typeof useDelivery>;
  cartCount: number;
  show: boolean;
  onClose: () => void;
  config: HeaderConfig;
}

const MobileMenu = ({ show, onClose, config, delivery, cartCount }: MobileMenuProps) => {
  const userName = useUser();
  const loginLink = useLoginHref();
  const { drawer, searchPlaceholder, logo } = config;

  if (!show) return null;

  const cart = config.actions.find(action => action.special === "cart");

  return (
    <div className="mobile-menu-overlay" onClick={onClose}>
      <div className="mobile-menu-panel" onClick={(e) => e.stopPropagation()}>
        <div className="mobile-menu-header">
          <Link
            className="drawer-logo"
            href={accountHref("/profile", !!userName, loginLink)}
            aria-label={userName ? `My Account, ${userName}` : "Sign in"}
            onClick={onClose}
          >
            <Image src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} unoptimized />
          </Link>
          <button type="button" className="mobile-menu-close" onClick={onClose} aria-label="Close menu">
            <FiX />
          </button>
        </div>

        {delivery && <PincodeSelector delivery={delivery} />}

        {drawer.showSearch && (
          <ProductSearch placeholder={searchPlaceholder} onClose={onClose} />
        )}

        {drawer.sections.map((section) => (
          <section key={section.title} className="drawer-section">
            <h6 className="drawer-title">{section.title}</h6>
            <ul className={`drawer-${section.layout}`}>
              {section.items.map((entry) => {
                const isTile = section.layout === "tiles";
                const item = isTile && entry.icon === "wallet"
                  ? { label: "My Cart", href: cart?.href ?? "/cart", icon: cart?.icon ?? "cart", image: undefined }
                  : entry;
                const showCount = isTile && item.icon === (cart?.icon ?? "cart") && cartCount > 0;
                return (
                  <li key={item.label}>
                    <Link href={accountHref(item.href, !!userName, loginLink)} onClick={onClose}>
                      {section.layout !== "links" && (
                        <span className="drawer-media">
                          {item.image ? (
                            <Image src={item.image} alt="" width={64} height={64} unoptimized />
                          ) : (
                            <HeaderIcon name={item.icon} />
                          )}
                          {showCount && (
                            <span className="icon-badge" aria-label={`${cartCount} items`}>
                              {cartCount > 99 ? "99+" : cartCount}
                            </span>
                          )}
                        </span>
                      )}
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};

export default MobileMenu;




// "use client";
// import React, { useEffect, useRef, useState } from "react";
// import { Row, Col } from "react-bootstrap";
// import Link from "next/link";
// import Image from "next/image";
// import ProductSearch from "./ProductSearch";
// import { FiChevronDown, FiMenu } from "react-icons/fi";
// import MobileMenu from "./MobileMenu";
// import { useDelivery } from "@/components/hooks/useDelivery";
// import PincodeSelector from "./PincodeSelector";
// import { HeaderIcon } from "@/lib/headerIcons";
// import { useCartCount, useUser } from "@/components/hooks/useHeaderState";
// import { defaultHeaderConfig } from "@/data/HeaderData";
// import type { HeaderConfig } from "@/types/header";

// // The original bag action points to the seller page. Keep custom bag links intact.
// const sellerHref = defaultHeaderConfig.actions.find(action => action.icon === "bag")?.href;
// const LABEL_CLASS = { lg: "d-none d-lg-inline", xl: "d-none d-xl-inline" };

// const TopHeader = ({ config }: { config: HeaderConfig }) => {
//   const delivery = useDelivery();
//   const seller = config.actions.find(action => action.icon === "bag" && action.href === sellerHref);
//   const cartCount = useCartCount();
//   const userName = useUser();
//   const [showCategory, setShowCategory] = useState(false);
//   const [categoryValue, setCategoryValue] = useState("");
//   const searchCategories = [
//     { label: "All Categories", value: "" },
//     ...config.categories.map((c) => ({ label: c.label, value: c.label.toLowerCase().replace(/\s+/g, "-") })),
//   ];
//   const category = searchCategories.find((c) => c.value === categoryValue) ?? searchCategories[0];
//   const [showMobileMenu, setShowMobileMenu] = useState(false);
//   const [mobile, setMobile] = useState(false);
//   useEffect(() => {
//     const tablet = window.matchMedia("(min-width: 768px)");
//     const desktop = window.matchMedia("(min-width: 992px)");
//     const sync = () => {
//       setMobile(!tablet.matches);
//       setShowMobileMenu(false);
//     };
//     sync();
//     tablet.addEventListener("change", sync);
//     desktop.addEventListener("change", sync);
//     return () => {
//       tablet.removeEventListener("change", sync);
//       desktop.removeEventListener("change", sync);
//     };
//   }, []);

//   const categoryRef = useRef<HTMLDivElement>(null);

//   useEffect(() => {
//     if (!showCategory) return;
//     const close = (e: MouseEvent) => {
//       if (!categoryRef.current?.contains(e.target as Node)) setShowCategory(false);
//     };
//     document.addEventListener("mousedown", close);
//     return () => document.removeEventListener("mousedown", close);
//   }, [showCategory]);

//   return (
//     <div className="top-header-wrapper">
//       <Row className="align-items-center top-header-row g-0">
//         <Col xs="auto" className="d-lg-none">
//           <button
//             type="button"
//             className="menu-toggle"
//             onClick={() => setShowMobileMenu(true)}
//             aria-label="Open menu"
//           >
//             <FiMenu />
//           </button>
//         </Col>

//         <Col xs className="col-lg-2 logo-col">
//           <Link href="/" className="logo-link">
//             <Image src={config.logo.src} alt={config.logo.alt} width={config.logo.width} height={config.logo.height} priority unoptimized />
//           </Link>
//         </Col>

//         {!mobile && (
//           <Col className="location-col">
//             <PincodeSelector delivery={delivery} />
//           </Col>
//         )}

//         <Col lg={4} className="d-none d-lg-block search-col">
//           <div className="search-box">
//             <div className="category-select" ref={categoryRef}>
//               <button
//                 type="button"
//                 className="category-toggle"
//                 onClick={() => setShowCategory((s) => !s)}
//                 aria-haspopup="listbox"
//                 aria-expanded={showCategory}
//               >
//                 <span>{category.label}</span>
//                 <FiChevronDown className="category-arrow" />
//               </button>
//               {showCategory && (
//                 <ul className="category-dropdown" role="listbox">
//                   {searchCategories.map((cat) => (
//                     <li key={cat.label} role="option" aria-selected={cat.value === category.value}>
//                       <button
//                         type="button"
//                         onClick={() => {
//                           setCategoryValue(cat.value);
//                           setShowCategory(false);
//                         }}
//                       >
//                         {cat.label}
//                       </button>
//                     </li>
//                   ))}
//                 </ul>
//               )}
//             </div>
//             <span className="divider" />
//             <ProductSearch placeholder={config.searchPlaceholder} category={category.value} />
//           </div>
//         </Col>

//         <Col xs="auto" lg={4} className="right-icons icons-col">
//           {config.actions.map((action) => {
//             const a = action === seller ? { ...action, label: "Seller" } : action;
//             const showLabel = ["bag", "heart", "cart"].includes(a.icon);
//             const isCart = a.special === "cart";
//             return (
//               <Link
//                 key={a.label}
//                 href={a.href}
//                 className={`icon-item ${a.showOn === "desktop" ? "d-none d-lg-flex" : ""}`}
//                 aria-label={isCart && cartCount ? `${a.label}, ${cartCount} items` : a.special === "user" && userName ? userName : a.label}
//               >
//                 {isCart ? (
//                   <span className="icon-with-badge">
//                     <HeaderIcon name={a.icon} className="icon" />
//                     {cartCount > 0 && <span className="icon-badge">{cartCount > 99 ? "99+" : cartCount}</span>}
//                   </span>
//                 ) : (
//                   <HeaderIcon name={a.icon} className="icon" />
//                 )}
//                 {(showLabel || a.labelFrom) && (
//                   <span className={showLabel ? "d-none d-md-inline" : LABEL_CLASS[a.labelFrom ?? "lg"]} title={a.special === "user" ? userName ?? undefined : undefined}>
//                     {a.special === "user" && userName ? userName.split(" ")[0] : a.label}
//                   </span>
//                 )}
//               </Link>
//             );
//           })}
//         </Col>
//       </Row>

//       <MobileMenu
//         config={config}
//         delivery={mobile ? delivery : undefined}
//         cartCount={cartCount}
//         show={showMobileMenu}
//         onClose={() => setShowMobileMenu(false)}
//       />
//     </div>
//   );
// };

// export default TopHeader;

"use client";
import React, { useEffect, useRef, useState } from "react";
import { Container, Row, Col } from "react-bootstrap";
import Link from "next/link";
import Image from "next/image";
import ProductSearch from "./ProductSearch";
import { FiChevronDown, FiMenu } from "react-icons/fi";
import MobileMenu from "./MobileMenu";
import { useDelivery } from "@/components/hooks/useDelivery";
import PincodeSelector from "./PincodeSelector";
import { HeaderIcon } from "@/lib/headerIcons";
import { useCartCount, useUser } from "@/components/hooks/useHeaderState";
import { defaultHeaderConfig } from "@/data/HeaderData";
import type { HeaderConfig } from "@/types/header";
import { accountHref } from "@/lib/redirect";
import { useLoginHref } from "@/components/hooks/useLoginHref";

// The original bag action points to the seller page. Keep custom bag links intact.
const sellerHref = defaultHeaderConfig.actions.find(action => action.icon === "bag")?.href;
const LABEL_CLASS = { lg: "d-none d-lg-inline", xl: "d-none d-xl-inline" };

const TopHeader = ({ config }: { config: HeaderConfig }) => {
  const delivery = useDelivery();
  const seller = config.actions.find(action => action.icon === "bag" && action.href === sellerHref);
  const cartCount = useCartCount();
  const userName = useUser();
  const loginLink = useLoginHref();
  const [showCategory, setShowCategory] = useState(false);
  const [categoryValue, setCategoryValue] = useState("");
  const searchCategories = [
    { label: "All Categories", value: "" },
    ...config.categories.map((c) => ({ label: c.label, value: c.label.toLowerCase().replace(/\s+/g, "-") })),
  ];
  const category = searchCategories.find((c) => c.value === categoryValue) ?? searchCategories[0];
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const tablet = window.matchMedia("(min-width: 768px)");
    const desktop = window.matchMedia("(min-width: 992px)");
    const sync = () => {
      setMobile(!tablet.matches);
      setShowMobileMenu(false);
    };
    sync();
    tablet.addEventListener("change", sync);
    desktop.addEventListener("change", sync);
    return () => {
      tablet.removeEventListener("change", sync);
      desktop.removeEventListener("change", sync);
    };
  }, []);

  const categoryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showCategory) return;
    const close = (e: MouseEvent) => {
      if (!categoryRef.current?.contains(e.target as Node)) setShowCategory(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [showCategory]);

  return (
    <div className="top-header-wrapper">
      <Container className="px-0">
      <Row className="align-items-center top-header-row g-0">
        <Col xs="auto" className="d-lg-none">
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setShowMobileMenu(true)}
            aria-label="Open menu"
          >
            <FiMenu />
          </button>
        </Col>

        <Col xs className="col-lg-2 logo-col">
          <Link href="/" className="logo-link">
            <Image src={config.logo.src} alt={config.logo.alt} width={config.logo.width} height={config.logo.height} priority unoptimized />
          </Link>
        </Col>

        {!mobile && (
          <Col className="location-col">
            <PincodeSelector delivery={delivery} />
          </Col>
        )}

        <Col lg={4} className="d-none d-lg-block search-col">
          <div className="search-box">
            <div className="category-select" ref={categoryRef}>
              <button
                type="button"
                className="category-toggle"
                onClick={() => setShowCategory((s) => !s)}
                aria-haspopup="listbox"
                aria-expanded={showCategory}
              >
                <span>{category.label}</span>
                <FiChevronDown className="category-arrow" />
              </button>
              {showCategory && (
                <ul className="category-dropdown" role="listbox">
                  {searchCategories.map((cat) => (
                    <li key={cat.label} role="option" aria-selected={cat.value === category.value}>
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryValue(cat.value);
                          setShowCategory(false);
                        }}
                      >
                        {cat.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <span className="divider" />
            <ProductSearch placeholder={config.searchPlaceholder} category={category.value} />
          </div>
        </Col>

        <Col xs="auto" lg={4} className="right-icons icons-col">
          {config.actions.map((action) => {
            const a = action === seller ? { ...action, label: "Seller" } : action;
            const showLabel = ["bag", "heart", "cart"].includes(a.icon);
            const isCart = a.special === "cart";
            return (
              <Link
                key={a.label}
                href={accountHref(a.href, !!userName, loginLink)}
                className={`icon-item ${a.showOn === "desktop" ? "d-none d-lg-flex" : ""}`}
                aria-label={isCart && cartCount ? `${a.label}, ${cartCount} items` : a.special === "user" && userName ? userName : a.label}
              >
                {isCart ? (
                  <span className="icon-with-badge">
                    <HeaderIcon name={a.icon} className="icon" />
                    {cartCount > 0 && <span className="icon-badge">{cartCount > 99 ? "99+" : cartCount}</span>}
                  </span>
                ) : (
                  <HeaderIcon name={a.icon} className="icon" />
                )}
                {(showLabel || a.labelFrom) && (
                  <span className={showLabel ? "d-none d-md-inline" : LABEL_CLASS[a.labelFrom ?? "lg"]} title={a.special === "user" ? userName ?? undefined : undefined}>
                    {a.special === "user" && userName ? userName.split(" ")[0] : a.label}
                  </span>
                )}
              </Link>
            );
          })}
        </Col>
      </Row>
      </Container>

      <MobileMenu
        config={config}
        delivery={mobile ? delivery : undefined}
        cartCount={cartCount}
        show={showMobileMenu}
        onClose={() => setShowMobileMenu(false)}
      />
    </div>
  );
};

export default TopHeader;
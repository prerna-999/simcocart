// "use client";

// import { useState } from "react";
// import { Row, Col } from "react-bootstrap";
// import Link from "next/link";
// import type { HeaderConfig, MenuItem } from "@/types/header";
// import { useUser } from "@/components/hooks/useHeaderState";

// const HeaderMain = ({ config }: { config: HeaderConfig }) => {
//   const { menuSections, navItems } = config;
//   const userName = useUser();
//   const [showSidebar, setShowSidebar] = useState(false);
//   const [isClosing, setIsClosing] = useState(false);

//   const [panelStack, setPanelStack] = useState<MenuItem[]>([]);

//   const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

//   const [isDragging, setIsDragging] = useState(false);
//   const [startX, setStartX] = useState(0);
//   const [scrollLeft, setScrollLeft] = useState(0);

//   const openSidebar = () => {
//     setPanelStack([]);
//     setShowSidebar(true);
//   };

//   const closeSidebar = () => {
//     setIsClosing(true);
//     setTimeout(() => {
//       setShowSidebar(false);
//       setIsClosing(false);
//       setPanelStack([]);
//     }, 300);
//   };

//   const pushPanel = (item: MenuItem) => {
//     if (item.children && item.children.length > 0) {
//       setPanelStack((prev) => [...prev, item]);
//     } else {
//       closeSidebar();
//     }
//   };

//   const popPanel = () => {
//     setPanelStack((prev) => prev.slice(0, -1));
//   };

//   const toggleSection = (title: string) => {
//     setExpandedSections((prev) => ({ ...prev, [title]: !prev[title] }));
//   };

//   const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
//     setIsDragging(true);
//     setStartX(e.pageX - e.currentTarget.offsetLeft);
//     setScrollLeft(e.currentTarget.scrollLeft);
//   };

//   const handleMouseLeave = () => setIsDragging(false);
//   const handleMouseUp = () => setIsDragging(false);

//   const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
//     if (!isDragging) return;
//     e.preventDefault();
//     const x = e.pageX - e.currentTarget.offsetLeft;
//     const walk = (x - startX) * 1.5;
//     e.currentTarget.scrollLeft = scrollLeft - walk;
//   };

//   const renderItem = (item: MenuItem) => (
//     <Row key={item.label} className="sidebar-row m-0 align-items-center">
//       <Col xs={11} className="p-0">
//         {item.children ? (
//           <button className="sidebar-link sidebar-link-btn" onClick={() => pushPanel(item)}>
//             {item.label}
//           </button>
//         ) : (
//           <Link href={item.href ?? "#"} className="sidebar-link" onClick={closeSidebar}>
//             {item.label}
//           </Link>
//         )}
//       </Col>
//       <Col xs={1} className="p-0 text-end">
//         {item.children && <span className="chevron">›</span>}
//       </Col>
//     </Row>
//   );

//   return (
//     <>
//       <Row className="top-header m-0">
//         <Col xs="auto" className="hamburger-col d-flex align-items-center">
//           <button type="button" className="hamburger-btn" onClick={openSidebar} aria-label="Open categories menu">
//             <span />
//             <span />
//             <span />
//           </button>
//         </Col>

//         <Col
//           xs
//           className={`nav-scroll-col d-flex align-items-center ${isDragging ? "dragging" : ""}`}
//           onMouseDown={handleMouseDown}
//           onMouseLeave={handleMouseLeave}
//           onMouseUp={handleMouseUp}
//           onMouseMove={handleMouseMove}
//         >
//           <Row className="nav-items flex-nowrap m-0">
//             {navItems.map((item) => (
//               <Col key={item.label} xs="auto" className="nav-item-col">
//                 {item.href ? (
//                   <Link href={item.href} className="nav-item-text" draggable={false}>
//                     {item.label}
//                   </Link>
//                 ) : (
//                   <button type="button" className="nav-item-text nav-item-btn" onClick={openSidebar}>
//                     {item.label}
//                   </button>
//                 )}
//               </Col>
//             ))}
//           </Row>
//         </Col>
//       </Row>

//       {showSidebar && (
//         <div className={`sidebar-overlay ${isClosing ? "closing" : ""}`} onClick={closeSidebar}>
//           <div
//             className={`sidebar-panel ${isClosing ? "closing" : ""}`}
//             onClick={(e) => e.stopPropagation()}
//           >
//             <Row className="sidebar-header m-0 align-items-center">
//               <Col xs={2} className="p-0">
//                 <div className="avatar-icon" />
//               </Col>
//               <Col xs={8} className="p-0">
//                 <Link href="/profile" className="sidebar-greeting" onClick={closeSidebar}>
//                   {userName ? `Hello, ${userName.split(" ")[0]}` : "Hello, sign in"}
//                 </Link>
//               </Col>
//               <Col xs={2} className="p-0 text-end">
//                 <button type="button" className="close-btn" onClick={closeSidebar} aria-label="Close menu">
//                   ✕
//                 </button>
//               </Col>
//             </Row>

//             <div
//               className="sidebar-track"
//               style={{ transform: `translateX(-${panelStack.length * 100}%)` }}
//             >
          
//               <div className="sidebar-panel-page">
//                 <div className="sidebar-body">
//                   {menuSections.map((section, idx) => {
//                     const isExpanded = !!expandedSections[section.title];
//                     const shouldTruncate =
//                       section.visibleCount !== undefined &&
//                       section.items.length > section.visibleCount;
//                     const visibleItems =
//                       shouldTruncate && !isExpanded
//                         ? section.items.slice(0, section.visibleCount)
//                         : section.items;
//                     const isLast = idx === menuSections.length - 1;

//                     return (
//                       <div key={section.title}>
//                         <h6 className="sidebar-section-title">{section.title}</h6>
//                         {visibleItems.map(renderItem)}
//                         {shouldTruncate && (
//                           <button
//                             className="see-more-btn"
//                             onClick={() => toggleSection(section.title)}
//                           >
//                             {isExpanded ? "see less" : "see all"}
//                             <span className={`see-more-arrow ${isExpanded ? "up" : "down"}`}>
//                             </span>
//                           </button>
//                         )}
//                         {!isLast && <hr className="sidebar-divider" />}
//                       </div>
//                     );
//                   })}
//                 </div>
//               </div>

            
//               {panelStack.map((panelItem, depth) => (
//                 <div key={panelItem.label + depth} className="sidebar-panel-page">
//                   <button className="sidebar-back-btn" onClick={popPanel}>
//                     <span className="back-arrow">‹</span> main menu
//                   </button>
//                   <div className="sidebar-body">
//                     <h6 className="sidebar-section-title">{panelItem.label}</h6>
//                     {(panelItem.children ?? []).map(renderItem)}
//                   </div>
//                 </div>
//               ))}
//             </div>
//           </div>
//         </div>
//       )}
//     </>
//   );
// };

// export default HeaderMain;


"use client";

import { useState } from "react";
import { Container, Row, Col } from "react-bootstrap";
import Link from "next/link";
import type { HeaderConfig, MenuItem } from "@/types/header";
import { useUser } from "@/components/hooks/useHeaderState";
import { accountHref } from "@/lib/redirect";
import { useLoginHref } from "@/components/hooks/useLoginHref";

const HeaderMain = ({ config }: { config: HeaderConfig }) => {
  const { menuSections, navItems } = config;
  const userName = useUser();
  const loginLink = useLoginHref();
  const [showSidebar, setShowSidebar] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const [panelStack, setPanelStack] = useState<MenuItem[]>([]);

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const openSidebar = () => {
    setPanelStack([]);
    setShowSidebar(true);
  };

  const closeSidebar = () => {
    setIsClosing(true);
    setTimeout(() => {
      setShowSidebar(false);
      setIsClosing(false);
      setPanelStack([]);
    }, 300);
  };

  const pushPanel = (item: MenuItem) => {
    if (item.children && item.children.length > 0) {
      setPanelStack((prev) => [...prev, item]);
    } else {
      closeSidebar();
    }
  };

  const popPanel = () => {
    setPanelStack((prev) => prev.slice(0, -1));
  };

  const toggleSection = (title: string) => {
    setExpandedSections((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsDragging(true);
    setStartX(e.pageX - e.currentTarget.offsetLeft);
    setScrollLeft(e.currentTarget.scrollLeft);
  };

  const handleMouseLeave = () => setIsDragging(false);
  const handleMouseUp = () => setIsDragging(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX - e.currentTarget.offsetLeft;
    const walk = (x - startX) * 1.5;
    e.currentTarget.scrollLeft = scrollLeft - walk;
  };

  const renderItem = (item: MenuItem) => (
    <Row key={item.label} className="sidebar-row m-0 align-items-center">
      <Col xs={11} className="p-0">
        {item.children ? (
          <button className="sidebar-link sidebar-link-btn" onClick={() => pushPanel(item)}>
            {item.label}
          </button>
        ) : (
          <Link href={accountHref(item.href ?? "#", !!userName, loginLink)} className="sidebar-link" onClick={closeSidebar}>
            {item.label}
          </Link>
        )}
      </Col>
      <Col xs={1} className="p-0 text-end">
        {item.children && <span className="chevron">›</span>}
      </Col>
    </Row>
  );

  return (
    <>
      <div className="top-header">
      <Container className="px-0">
      <Row className="m-0">
        <Col xs="auto" className="hamburger-col d-flex align-items-center">
          <button type="button" className="hamburger-btn" onClick={openSidebar} aria-label="Open categories menu">
            <span />
            <span />
            <span />
          </button>
        </Col>

        <Col
          xs
          className={`nav-scroll-col d-flex align-items-center ${isDragging ? "dragging" : ""}`}
          onMouseDown={handleMouseDown}
          onMouseLeave={handleMouseLeave}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
        >
          <Row className="nav-items flex-nowrap m-0">
            {navItems.map((item) => (
              <Col key={item.label} xs="auto" className="nav-item-col">
                {item.href ? (
                  <Link href={accountHref(item.href, !!userName, loginLink)} className="nav-item-text" draggable={false}>
                    {item.label}
                  </Link>
                ) : (
                  <button type="button" className="nav-item-text nav-item-btn" onClick={openSidebar}>
                    {item.label}
                  </button>
                )}
              </Col>
            ))}
          </Row>
        </Col>
      </Row>
      </Container>
      </div>

      {showSidebar && (
        <div className={`sidebar-overlay ${isClosing ? "closing" : ""}`} onClick={closeSidebar}>
          <div
            className={`sidebar-panel ${isClosing ? "closing" : ""}`}
            onClick={(e) => e.stopPropagation()}
          >
            <Row className="sidebar-header m-0 align-items-center">
              <Col xs={2} className="p-0">
                <div className="avatar-icon" />
              </Col>
              <Col xs={8} className="p-0">
                <Link href={accountHref("/profile", !!userName, loginLink)} className="sidebar-greeting" onClick={closeSidebar}>
                  {userName ? `Hello, ${userName.split(" ")[0]}` : "Hello, sign in"}
                </Link>
              </Col>
              <Col xs={2} className="p-0 text-end">
                <button type="button" className="close-btn" onClick={closeSidebar} aria-label="Close menu">
                  ✕
                </button>
              </Col>
            </Row>

            <div
              className="sidebar-track"
              style={{ transform: `translateX(-${panelStack.length * 100}%)` }}
            >
          
              <div className="sidebar-panel-page">
                <div className="sidebar-body">
                  {menuSections.map((section, idx) => {
                    const isExpanded = !!expandedSections[section.title];
                    const shouldTruncate =
                      section.visibleCount !== undefined &&
                      section.items.length > section.visibleCount;
                    const visibleItems =
                      shouldTruncate && !isExpanded
                        ? section.items.slice(0, section.visibleCount)
                        : section.items;
                    const isLast = idx === menuSections.length - 1;

                    return (
                      <div key={section.title}>
                        <h6 className="sidebar-section-title">{section.title}</h6>
                        {visibleItems.map(renderItem)}
                        {shouldTruncate && (
                          <button
                            className="see-more-btn"
                            onClick={() => toggleSection(section.title)}
                          >
                            {isExpanded ? "see less" : "see all"}
                            <span className={`see-more-arrow ${isExpanded ? "up" : "down"}`}>
                            </span>
                          </button>
                        )}
                        {!isLast && <hr className="sidebar-divider" />}
                      </div>
                    );
                  })}
                </div>
              </div>

            
              {panelStack.map((panelItem, depth) => (
                <div key={panelItem.label + depth} className="sidebar-panel-page">
                  <button className="sidebar-back-btn" onClick={popPanel}>
                    <span className="back-arrow">‹</span> main menu
                  </button>
                  <div className="sidebar-body">
                    <h6 className="sidebar-section-title">{panelItem.label}</h6>
                    {(panelItem.children ?? []).map(renderItem)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default HeaderMain;
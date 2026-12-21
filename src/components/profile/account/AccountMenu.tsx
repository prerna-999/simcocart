import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { setUserName } from '@/lib/Header';
import { ACCOUNT_TABS, TAB_LABELS, tabHref, type AccountTab } from '@/lib/tabs';

// Sidebar on desktop, horizontally scrollable tab strip on mobile (see .account-menu in account.css).
// The scrollbar is hidden, so the strip also scrolls with the mouse wheel and by click-and-drag.
export default function AccountMenu({ active }: { active: AccountTab }) {
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const scrolls = () => el.scrollWidth > el.clientWidth; // false in the desktop sidebar

    // Mouse wheel (vertical) -> horizontal scroll. Native listener: React's onWheel is passive.
    const onWheel = (e: WheelEvent) => {
      if (!scrolls() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const max = el.scrollWidth - el.clientWidth;
      if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max)) return; // let the page scroll at the ends
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };

    // Click-and-drag (mouse only; touch already scrolls natively).
    let startX = 0, startLeft = 0, dragging = false, moved = false;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !scrolls()) return;
      dragging = true; moved = false; startX = e.clientX; startLeft = el.scrollLeft;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 5) return;
      moved = true;
      el.classList.add('dragging');
      el.scrollLeft = startLeft - dx;
    };
    const onUp = () => { dragging = false; el.classList.remove('dragging'); };
    // A drag must not count as a click on the link under the cursor.
    const onClick = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('click', onClick, true);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('click', onClick, true);
    };
  }, []);

  return (
    <nav ref={nav} aria-label="Account sections" className="account-menu">
      {ACCOUNT_TABS.map(tab => (
        <Link
          key={tab}
          href={tabHref(tab)}
          shallow
          draggable={false}
          className={'account-menu-item' + (tab === active ? ' active' : '')}
          aria-current={tab === active ? 'page' : undefined}
        >
          {TAB_LABELS[tab]}
        </Link>
      ))}
      <button type="button" className="account-menu-item account-logout" onClick={() => setUserName(null)}>Logout</button>
    </nav>
  );
}

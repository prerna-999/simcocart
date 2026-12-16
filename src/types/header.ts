export type MenuItem = {
  label: string;
  href?: string;
  children?: MenuItem[];
};

export type NavItem = { label: string; href?: string; action?: "categories" };

export type MenuSection = { title: string; items: MenuItem[]; visibleCount?: number };

/* One link inside the mobile/tablet toggle drawer. `image` (URL) wins over `icon` (key). */
export type DrawerItem = { label: string; href: string; icon?: string; image?: string };

export type DrawerSection = {
  title: string;
  layout: "list" | "tiles" | "links";
  items: DrawerItem[];
};

/* Right side icons of the header (bag, heart, cart, account...) */
export type HeaderAction = {
  label: string;
  href: string;
  icon: string;
  labelFrom?: "lg" | "xl";
  showOn?: "all" | "desktop";
  special?: "cart" | "user";
};

/* Everything the admin dashboard controls. Served by GET /api/header-config */
export type HeaderConfig = {
  logo: { src: string; alt: string; width: number; height: number };
  searchPlaceholder: string;
  actions: HeaderAction[];
  navItems: NavItem[];
  categories: MenuItem[];
  menuSections: MenuSection[];
  drawer: { showSearch: boolean; showPincode: boolean; sections: DrawerSection[] };
};

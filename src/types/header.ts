export type MenuItem = {
  label: string;
  href?: string;
  children?: MenuItem[];
};

export type NavItem = { label: string; href?: string; action?: "categories" };

export type MenuSection = { title: string; items: MenuItem[]; visibleCount?: number };

export type DrawerItem = { label: string; href: string; icon?: string; image?: string };

export type DrawerSection = {
  title: string;
  layout: "list" | "tiles" | "links";
  items: DrawerItem[];
};

export type HeaderAction = {
  label: string;
  href: string;
  icon: string;
  labelFrom?: "lg" | "xl";
  showOn?: "all" | "desktop";
  special?: "cart" | "user";
};

export type HeaderConfig = {
  logo: { src: string; alt: string; width: number; height: number };
  searchPlaceholder: string;
  actions: HeaderAction[];
  navItems: NavItem[];
  categories: MenuItem[];
  menuSections: MenuSection[];
  drawer: { showSearch: boolean; showPincode: boolean; sections: DrawerSection[] };
};

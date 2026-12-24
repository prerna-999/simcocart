export const ACCOUNT_TABS = [
  'overview',
  'profile',
  'orders',
  'addresses',
  'wishlist',
  'settings',
  'help',
] as const;
export type AccountTab = (typeof ACCOUNT_TABS)[number];

// Tabs that already have their own page. Their content is not rebuilt here.
export const TAB_PAGES: Partial<Record<AccountTab, string>> = {
  orders: '/orders',
  wishlist: '/wishlist',
};

export const TAB_LABELS: Record<AccountTab, string> = {
  overview: 'Overview',
  profile: 'My Profile',
  orders: 'My Orders',
  addresses: 'Saved Addresses',
  wishlist: 'Wishlist',
  settings: 'Account Settings',
  help: 'Help & Support',
};

// /profile?tab=addresses. Unknown, missing or repeated values fall back to overview.
export function parseTab(value: string | string[] | undefined): AccountTab {
  const tab = Array.isArray(value) ? value[0] : value;
  return ACCOUNT_TABS.find((t) => t === tab) ?? 'overview';
}

export const tabHref = (tab: AccountTab) =>
  TAB_PAGES[tab] ?? (tab === 'overview' ? '/profile' : '/profile?tab=' + tab);

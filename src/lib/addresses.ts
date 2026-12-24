import { PINCODE_REGEX } from '@/lib/pincode';

// Demo store. Replace with API calls when the backend is ready.
// Keep the function signatures: swap the bodies for fetch() calls and make them async.
const KEY = 'simcocart_addresses';
export const ADDRESSES_EVENT = 'addresses-updated';
export const MAX_ADDRESSES = 5;
export const PHONE_REGEX = /^[6-9][0-9]{9}$/;

export const ADDRESS_LABELS = ['Home', 'Work', 'Other'] as const;
export type AddressLabel = (typeof ADDRESS_LABELS)[number];

export type Address = {
  id: string;
  label: AddressLabel;
  name: string;
  phone: string;
  line: string;
  city: string;
  pincode: string;
  apartment?: string;
  state?: string;
  email?: string;
  isDefault: boolean;
};

export type AddressValues = Omit<Address, 'id'>;
export type AddressField = 'name' | 'phone' | 'line' | 'city' | 'pincode';
export type AddressErrors = Partial<Record<AddressField, string>>;

const isLabel = (value: unknown): value is AddressLabel =>
  ADDRESS_LABELS.some((label) => label === value);

function isAddress(value: unknown): value is Address {
  if (!value || typeof value !== 'object') return false;
  const a = value as Record<string, unknown>;
  return (
    typeof a.id === 'string' &&
    isLabel(a.label) &&
    typeof a.name === 'string' &&
    typeof a.phone === 'string' &&
    typeof a.line === 'string' &&
    typeof a.city === 'string' &&
    typeof a.pincode === 'string' &&
    typeof a.isDefault === 'boolean'
  );
}

// Guarantees exactly one default (when the list is not empty), even if storage was edited by hand.
function normalise(list: Address[]): Address[] {
  if (!list.length) return list;
  const defaultId = (list.find((a) => a.isDefault) ?? list[0]).id;
  return list.map((a) =>
    a.isDefault === (a.id === defaultId) ? a : { ...a, isDefault: a.id === defaultId },
  );
}

export const newAddressId = () =>
  'addr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function readAddresses(): Address[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? normalise(list.filter(isAddress)) : [];
  } catch {
    return [];
  }
}

// Returns false when storage is blocked/full, so the UI can tell the person.
function writeAddresses(list: Address[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(normalise(list)));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(ADDRESSES_EVENT));
  return true;
}

// Add or update by id. The first address is always default; only one default at a time.
export function saveAddress(address: Address): boolean {
  const list = readAddresses();
  const index = list.findIndex((a) => a.id === address.id);
  if (index < 0 && list.length >= MAX_ADDRESSES) return false;

  const makeDefault =
    address.isDefault || list.length === 0 || (index >= 0 && list[index].isDefault);
  const next = list.map((a) => (makeDefault ? { ...a, isDefault: false } : a));
  const saved: Address = { ...address, isDefault: makeDefault };
  if (index < 0) next.push(saved);
  else next[index] = saved;
  return writeAddresses(next);
}

// Deleting the default promotes the first remaining address (handled by normalise).
export function deleteAddress(id: string): boolean {
  return writeAddresses(readAddresses().filter((a) => a.id !== id));
}

export function setDefaultAddress(id: string): boolean {
  const list = readAddresses();
  if (!list.some((a) => a.id === id)) return false;
  return writeAddresses(list.map((a) => ({ ...a, isDefault: a.id === id })));
}

// Same rules as checkout.tsx. Reusable on the server later.
export function validateAddress(values: AddressValues): AddressErrors {
  const errors: AddressErrors = {};
  if (!values.name.trim()) errors.name = 'Enter the full name.';
  if (!PHONE_REGEX.test(values.phone.trim()))
    errors.phone = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.';
  if (!values.line.trim()) errors.line = 'Enter the house no., street and area.';
  if (!values.city.trim()) errors.city = 'Enter the city.';
  if (!PINCODE_REGEX.test(values.pincode.trim()))
    errors.pincode = 'Enter a valid 6-digit PIN code that does not start with 0.';
  return errors;
}

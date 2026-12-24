import {
  FiCreditCard,
  FiGift,
  FiHeart,
  FiHelpCircle,
  FiHome,
  FiMail,
  FiPackage,
  FiPhone,
  FiSettings,
  FiShoppingBag,
  FiShoppingCart,
  FiSmartphone,
  FiStar,
  FiTag,
  FiTruck,
  FiUser,
} from 'react-icons/fi';

const headerIcons = {
  user: FiUser,
  truck: FiTruck,
  wallet: FiCreditCard,
  heart: FiHeart,
  bag: FiShoppingBag,
  cart: FiShoppingCart,
  home: FiHome,
  package: FiPackage,
  help: FiHelpCircle,
  mail: FiMail,
  phone: FiPhone,
  gift: FiGift,
  tag: FiTag,
  star: FiStar,
  settings: FiSettings,
  mobile: FiSmartphone,
} as const;

export const iconKeys = Object.keys(headerIcons);

export const HeaderIcon = ({ name, className }: { name?: string; className?: string }) => {
  const Icon = headerIcons[name as keyof typeof headerIcons];
  return Icon ? <Icon className={className} /> : null;
};

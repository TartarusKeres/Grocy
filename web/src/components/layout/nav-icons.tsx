// Owner WP: P1-13
// Lucide equivalents of the legacy FontAwesome menu icons (views/layout/default.blade.php).
import {
  ArrowLeftRight,
  Barcode,
  History,
  House,
  Info,
  KeyRound,
  Layers,
  List,
  LogOut,
  Package,
  PackagePlus,
  Pizza,
  Play,
  Send,
  ShoppingCart,
  Table,
  UserCog,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";

import type { NavIconName } from "./navigation";

export const NAV_ICONS: Readonly<Record<NavIconName, LucideIcon>> = {
  stock: Package, // fa-box
  stockentries: Layers, // ADD-002, no legacy entry
  stockjournal: History, // ADD-002, no legacy entry
  shoppinglist: ShoppingCart, // fa-shopping-cart
  recipes: Pizza, // fa-pizza-slice
  mealplan: Send, // fa-paper-plane
  chores: House, // fa-home
  purchase: PackagePlus, // fa-cart-plus
  consume: Utensils, // fa-utensils
  transfer: ArrowLeftRight, // fa-exchange-alt
  inventory: List, // fa-list
  choretracking: Play, // fa-play
  masterdata: Table, // fa-table
  usersettings: UserCog, // fa-user-cog
  users: Users, // fa-users
  barcode: Barcode, // fa-barcode
  about: Info, // fa-info
  logout: LogOut, // fa-sign-out-alt
  password: KeyRound, // fa-key
};

export function NavIcon({
  name,
  className,
}: {
  name: NavIconName | undefined;
  className?: string;
}) {
  if (!name) return null;
  const Icon = NAV_ICONS[name];
  return <Icon aria-hidden="true" className={className} />;
}

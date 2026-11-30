import {
  Banknote,
  BookOpen,
  Camera,
  Calendar,
  Dumbbell,
  Folder,
  Hammer,
  Handshake,
  Heart,
  House,
  Megaphone,
  Music,
  Package,
  PartyPopper,
  Smartphone,
  Sparkles,
  Truck,
  Users,
  Utensils,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** Department icon ids accepted by the API, mapped to their lucide components. */
export const DEPARTMENT_ICONS: Record<string, LucideIcon> = {
  folder: Folder,
  handshake: Handshake,
  hammer: Hammer,
  sparkles: Sparkles,
  dumbbell: Dumbbell,
  wallet: Wallet,
  'party-popper': PartyPopper,
  'book-open': BookOpen,
  smartphone: Smartphone,
  house: House,
  music: Music,
  utensils: Utensils,
  banknote: Banknote,
  heart: Heart,
  users: Users,
  truck: Truck,
  package: Package,
  wrench: Wrench,
  camera: Camera,
  calendar: Calendar,
  megaphone: Megaphone,
};

export const DEFAULT_DEPARTMENT_ICON = 'folder';

export const DEPARTMENT_ICON_IDS = Object.keys(DEPARTMENT_ICONS);

export const isDepartmentIconId = (value: string): boolean =>
  Object.prototype.hasOwnProperty.call(DEPARTMENT_ICONS, value);

/** Returns the component for an icon id; empty or unknown ids get the default icon. */
export function resolveDepartmentIcon(id: string): LucideIcon {
  return isDepartmentIconId(id) ? DEPARTMENT_ICONS[id] : DEPARTMENT_ICONS[DEFAULT_DEPARTMENT_ICON];
}

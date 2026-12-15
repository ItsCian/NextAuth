import { LayoutDashboard, type LucideIcon } from "lucide-react";

/** A page link in the sidebar. */
export interface NavItem {
  title: string;
  /** Route of the page. Also matches its sub-pages, for the active state. */
  url: string;
  icon: LucideIcon;
}

/**
 * The main pages of the signed-in area, in sidebar order. Add an entry here
 * and it shows in the sidebar, with its title in the top bar.
 * New routes outside `/dashboard` also need adding to the matcher in `proxy.ts`.
 */
export const mainNav: NavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
];

/**
 * The nav item for a path: an exact match, or the item whose URL the path
 * starts with (so `/projects/42` matches `/projects`).
 *
 * @param pathname - The current path, from `usePathname()`.
 */
export function findNavItem(pathname: string) {
  return mainNav.find(
    (item) => pathname === item.url || pathname.startsWith(`${item.url}/`),
  );
}

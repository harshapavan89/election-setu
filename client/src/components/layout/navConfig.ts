import { Home, Search, Palette, Users, FileText, type LucideIcon } from "lucide-react";
import type { RoleName } from "@/types";
import type { Key } from "@/i18n";

export interface NavItem {
  href: string;
  labelKey: Key<"nav">;
  icon: LucideIcon;
  /** Highlight this item for any route under these prefixes too. */
  match: string[];
}

const HOME: NavItem = { href: "/dashboard", labelKey: "home", icon: Home, match: ["/dashboard", "/import"] };
const SEARCH: NavItem = { href: "/voters", labelKey: "search", icon: Search, match: ["/voters"] };
const STUDIO: NavItem = { href: "/studio", labelKey: "studio", icon: Palette, match: ["/studio"] };
const SLIPS: NavItem = {
  href: "/studio/voter-slips",
  labelKey: "slips",
  icon: FileText,
  match: ["/studio/voter-slips"],
};
const TEAM: NavItem = { href: "/team", labelKey: "team", icon: Users, match: ["/team"] };

/**
 * The design shows Home / Search / Studio / Team for a campaign account and
 * Home / Search / Slips / Team on the admin screen. That is one difference in
 * one slot, so it is configuration rather than a second navigation bar.
 */
export const NAV_BY_ROLE: Record<RoleName, NavItem[]> = {
  SUPER_ADMIN: [
    { ...HOME, href: "/admin", match: ["/admin"] },
    SEARCH,
    SLIPS,
    TEAM,
  ],
  ORG_OWNER: [HOME, SEARCH, STUDIO, TEAM],
  MANAGER: [HOME, SEARCH, STUDIO, TEAM],
  SUB_ID: [HOME, SEARCH, TEAM],
};

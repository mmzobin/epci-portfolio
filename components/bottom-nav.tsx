"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon, type NavIconName } from "@/components/nav-icons";
import { useI18n } from "@/lib/i18n";
import type { DictKey } from "@/lib/dictionaries";

/**
 * Phone navigation: the sections at the bottom, under the thumb (Nov 2026).
 *
 * Replaces the sideways-scrolling chip row on small screens — that row showed
 * three of six sections and hid the rest past the edge. Icon AND label: an
 * icon alone is a guess, a label alone is too wide for a fifth of a phone.
 * Desktop keeps the chips in the header (lg:hidden here).
 *
 * The height is published as --epci-bottom-nav-h (globals.css), so the page
 * and anything sticking to the bottom — the tournament "join" bar, the
 * ranking "you" pill — sit above it, iPhone home indicator included.
 */
const ITEMS: { href: string; icon: NavIconName; label: DictKey; testId: string }[] = [
  { href: "/", icon: "home", label: "nav.home", testId: "tab-home" },
  { href: "/ranking", icon: "ranking", label: "nav.ranking", testId: "tab-ranking" },
  { href: "/tournaments", icon: "tournaments", label: "nav.tournaments", testId: "tab-tournaments" },
  { href: "/organizer", icon: "games", label: "nav.my_games", testId: "tab-organizer" }
];

/** `canManage`: organizers and admins get the fourth tab, "Управление играми". */
export function BottomNav({ canManage = false }: { canManage?: boolean }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const items = canManage ? ITEMS : ITEMS.filter((item) => item.href !== "/organizer");
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#090d0b]/95 backdrop-blur-xl lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label={t("nav.home")}
      data-testid="bottom-nav"
    >
      <div className={`mx-auto grid max-w-lg px-1 ${items.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
        {items.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-xs font-bold leading-none outline-none transition focus-visible:ring-2 focus-visible:ring-limeball/60 ${
                active ? "text-limeball" : "text-white/60 active:text-white"
              }`}
              data-testid={item.testId}
            >
              <NavIcon name={item.icon} size={22} />
              <span className="max-w-full truncate">{t(item.label)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

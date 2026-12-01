"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NavIcon, type NavIconName } from "@/components/nav-icons";

type HeaderNavLinkProps = {
  href: string;
  children: React.ReactNode;
  testId: string;
  /** same icon as the phone's bottom bar, so a section looks the same everywhere */
  icon?: NavIconName;
};

export function HeaderNavLink({ href, children, testId, icon }: HeaderNavLinkProps) {
  const pathname = usePathname();
  const ref = useRef<HTMLAnchorElement>(null);
  const isHome = href === "/";
  const isActive = isHome ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  // On a phone the chips are a sideways-scrolling row; "Управление играми"
  // can sit past the right edge. Bring the active chip into view — by moving
  // the row's scrollLeft only, never scrollIntoView, which would also nudge
  // the page vertically under a sticky header.
  useEffect(() => {
    const el = ref.current;
    const row = el?.parentElement;
    if (!isActive || !el || !row || row.scrollWidth <= row.clientWidth) return;
    const left = el.offsetLeft - row.offsetLeft;
    const target = left - (row.clientWidth - el.offsetWidth) / 2;
    row.scrollLeft = Math.max(0, target);
  }, [isActive]);

  return (
    <Link
      ref={ref}
      className={`epci-header-nav-link gap-1.5 ${isActive ? "epci-header-nav-link-active" : ""}`}
      href={href}
      aria-current={isActive ? "page" : undefined}
      data-testid={testId}
    >
      {icon ? <NavIcon name={icon} size={16} /> : null}
      {children}
    </Link>
  );
}

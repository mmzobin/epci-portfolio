"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/lib/i18n";
import { NavIcon } from "@/components/nav-icons";
import type { DictKey } from "@/lib/dictionaries";

const adminLinks: { href: string; labelKey: DictKey; testId: string }[] = [
  { href: "/admin/users", labelKey: "nav.admin_players", testId: "nav-admin" },
  { href: "/admin/clubs", labelKey: "nav.admin_clubs", testId: "nav-admin-clubs" },
  { href: "/admin/tournaments", labelKey: "nav.admin_tournaments", testId: "nav-admin-tournaments" }
];

/**
 * `compact`: the phone variant — an icon button beside the avatar, because on
 * phones the section chips moved to the bottom bar and "Admin" (for a couple
 * of people) does not deserve one of its five places.
 */
export function HeaderManageMenu({ compact = false }: { compact?: boolean } = {}) {
  const pathname = usePathname();
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [shouldRenderMenu, setShouldRenderMenu] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pointerTypeRef = useRef<string>("mouse");
  /*
   * Why the panel is portalled to <body> (the phone bug, Nov 2026).
   *
   * On a phone this menu sits in a sideways-scrolling chip row, inside a
   * header with backdrop-filter. Both trap a dropdown: the scroll row clips an
   * absolute child, and backdrop-filter makes the header the containing block
   * for `position: fixed`, so the "escaped" panel was still laid out and
   * hit-tested relative to the header — on iOS taps on it went nowhere.
   * Rendering into <body> takes it out of both.
   *
   * And hover is for mice only. Opening on mouseenter made iOS treat the first
   * tap as a hover (content changed under the finger, so the click is
   * swallowed); touch now toggles on tap, a mouse still opens on hover.
   */
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isActive = pathname.startsWith("/admin");

  function openMenu() {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) setAnchor({ top: rect.bottom, left: Math.max(8, Math.min(rect.left, window.innerWidth - 200)) });
    setShouldRenderMenu(true);
    setIsClosing(false);
    setIsOpen(true);
  }

  const closeMenuNow = useCallback(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setIsOpen(false);
    setIsClosing(true);
    closeTimerRef.current = setTimeout(() => {
      setShouldRenderMenu(false);
      setIsClosing(false);
    }, 110);
  }, []);

  function closeMenu() {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(closeMenuNow, 120);
  }

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !panelRef.current?.contains(target)) closeMenuNow();
    }
    // The layout moved under a fixed panel (rotation, resize): close rather than float detached.
    function closeOnResize() {
      closeMenuNow();
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") closeMenuNow();
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnResize);

    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnResize);
    };
  }, [closeMenuNow]);

  return (
    <div
      ref={menuRef}
      className="relative shrink-0"
      onPointerEnter={(e: ReactPointerEvent) => (e.pointerType === "mouse" ? openMenu() : undefined)}
      onPointerLeave={(e: ReactPointerEvent) => (e.pointerType === "mouse" ? closeMenu() : undefined)}
    >
      <button
        ref={buttonRef}
        className={compact ? `inline-flex h-10 w-10 items-center justify-center rounded-full outline-none transition focus-visible:ring-2 focus-visible:ring-limeball/70 ${isActive ? "bg-limeball text-court-dark" : "bg-[#141a17] text-white/80 hover:bg-[#1c2420]"}` : `epci-header-nav-link gap-1.5 ${isActive ? "epci-header-nav-link-active" : ""}`}
        aria-label={compact ? t("nav.manage") : undefined}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        data-testid={compact ? "nav-manage-mobile" : "nav-manage"}
        onPointerDown={(e) => {
          pointerTypeRef.current = e.pointerType;
        }}
        onClick={() => {
          // Mouse: hover already opened it, a click keeps it open. Touch and
          // keyboard: the tap is the only signal, so it toggles.
          if (pointerTypeRef.current === "mouse") openMenu();
          else if (isOpen) closeMenuNow();
          else openMenu();
          pointerTypeRef.current = "keyboard";
        }}
      >
        {compact ? <NavIcon name="admin" size={18} /> : (
          <>
            <NavIcon name="admin" size={16} />
            <span>{t("nav.manage")}</span>
          </>
        )}
        {compact ? null : (
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 opacity-70" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </button>

      {shouldRenderMenu && mounted
        ? createPortal(
        <div
          ref={panelRef}
          className="fixed z-50 pt-2"
          style={anchor ? { top: anchor.top, left: anchor.left } : undefined}
          onPointerEnter={(e) => (e.pointerType === "mouse" && closeTimerRef.current ? clearTimeout(closeTimerRef.current) : undefined)}
          onPointerLeave={(e) => (e.pointerType === "mouse" ? closeMenu() : undefined)}
        >
          <div
            className={`epci-nav-dropdown-panel ${isClosing ? "epci-nav-dropdown-panel-out" : ""}`}
            role="menu"
            data-testid="manage-menu"
          >
            {adminLinks.map((link) => {
              const linkActive = pathname === link.href || pathname.startsWith(`${link.href}/`);

              return (
                <Link
                  key={link.href}
                  className={`epci-nav-dropdown-item ${
                    linkActive ? "bg-white/10 text-limeball" : "text-white"
                  }`}
                  href={link.href}
                  role="menuitem"
                  aria-current={linkActive ? "page" : undefined}
                  data-testid={link.testId}
                  onClick={closeMenuNow}
                >
                  {t(link.labelKey)}
                </Link>
              );
            })}
          </div>
        </div>,
        document.body
      )
        : null}
    </div>
  );
}

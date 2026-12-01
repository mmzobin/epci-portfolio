import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { BottomNav } from "@/components/bottom-nav";
import { HeaderManageMenu } from "@/components/header-manage-menu";
import { HeaderNavLink } from "@/components/header-nav-link";
import { LangToggle } from "@/components/lang-toggle";
import { TelegramProvider } from "@/components/telegram-provider";
import { UserMenu } from "@/components/user-menu";
import { LangProvider } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/server-i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "EPCI | Exclusive Padel Crew Israel",
    template: "%s · EPCI"
  },
  description: "Find games, join tournaments, and connect with padel players across Israel."
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#090d0b"
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const { lang, t } = getT();
  const canManage = Boolean(user && ["ORGANIZER", "ADMIN"].includes(user.role));

  return (
    <html lang={lang}>
      <head>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </head>
      <body className={`flex min-h-dvh flex-col ${user ? "has-bottom-nav" : ""}`}>
        <LangProvider initialLang={lang}>
        <TelegramProvider authenticated={Boolean(user)} />
        {/* Header: wordmark, section chips with icons on desktop, language and
          * account on the right. On phones a signed-in user's sections move to
          * the bottom bar (BottomNav), so the header stays one short row. */}
        <header className="epci-header sticky top-0 z-20 text-white">
          <nav className="epci-shell grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-2.5 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:py-3">
            <Link href="/" className="group flex min-h-[44px] min-w-0 items-center gap-2.5 justify-self-start rounded-lg text-white outline-none focus-visible:ring-2 focus-visible:ring-limeball/70" data-testid="nav-home">
              <Image
                src="/brand/ui/epci-wordmark.svg"
                alt="EPCI"
                width={277}
                height={140}
                unoptimized
                priority
                className="h-7 w-auto transition group-hover:opacity-90 lg:h-8"
              />
              <span className="hidden truncate border-l border-white/10 pl-2.5 text-xs font-medium leading-tight text-white/60 xl:block">{t("brand.tagline")}</span>
            </Link>
            <div className={`epci-nav-scroll order-3 col-span-2 -mx-4 items-center gap-1.5 overflow-x-auto px-4 pb-0.5 lg:order-none lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:flex lg:overflow-visible lg:px-0 lg:pb-0 ${user ? "hidden" : "flex"}`}>
              {user ? (
                <>
                  <HeaderNavLink href="/" icon="home" testId="nav-home-tab">
                    {t("nav.home")}
                  </HeaderNavLink>
                  <HeaderNavLink href="/ranking" icon="ranking" testId="nav-ranking">
                    {t("nav.ranking")}
                  </HeaderNavLink>
                  <HeaderNavLink href="/tournaments" icon="tournaments" testId="nav-tournaments">
                    {t("nav.tournaments")}
                  </HeaderNavLink>
                  {canManage ? (
                    <HeaderNavLink href="/organizer" icon="games" testId="nav-organizer">
                      {t("nav.manage_games")}
                    </HeaderNavLink>
                  ) : null}
                  {user.role === "ADMIN" ? <HeaderManageMenu /> : null}
                </>
              ) : (
                <HeaderNavLink href="/login" testId="nav-login">
                  {t("nav.login")}
                </HeaderNavLink>
              )}
            </div>
            <div className="flex items-center gap-2 justify-self-end lg:col-start-3 lg:row-start-1">
              {user?.role === "ADMIN" ? (
                <div className="lg:hidden">
                  <HeaderManageMenu compact />
                </div>
              ) : null}
              <LangToggle />
              {user ? (
                <UserMenu user={user} />
              ) : (
                <Link className="epci-cta epci-cta-lime min-h-[40px] rounded-full px-4 text-sm" href="/register" data-testid="nav-register">
                  {t("nav.signup")}
                </Link>
              )}
            </div>
          </nav>
        </header>
        <main className="epci-shell flex-1 py-5 sm:py-8">{children}</main>
        {user ? <BottomNav canManage={canManage} /> : null}
        </LangProvider>
      </body>
    </html>
  );
}

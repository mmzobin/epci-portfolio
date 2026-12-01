import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { requireOrganizer } from "@/lib/auth";
import { listOrganizerGames } from "@/lib/games";

import type { Metadata } from "next";
import { getT } from "@/lib/server-i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = getT();
  return { title: lang === "ru" ? "Мои игры" : "My games" };
}

export default async function OrganizerPage({ searchParams }: { searchParams: { deleted?: string } }) {
  const currentUser = await requireOrganizer();
  const games = await listOrganizerGames(currentUser);

  const now = Date.now();
  const upcoming = games.filter((g) => g.startsAt.getTime() >= now);
  const past = games.filter((g) => g.startsAt.getTime() < now).reverse();
  const joined = (g: (typeof games)[number]) =>
    g.participations.filter((p) => ["JOINED", "PLAYED", "NO_SHOW"].includes(p.status)).length + ((g as { guestCount?: number }).guestCount ?? 0);
  const when = (d: Date) =>
    `${new Intl.DateTimeFormat("en-US", { weekday: "short", day: "numeric", month: "short" }).format(d)} · ${new Intl.DateTimeFormat("en-US", { timeStyle: "short" }).format(d)}`;

  // Cards, not a table (design shared with the production app): upcoming
  // games as tiles with the seat strip, past ones as compact rows below.
  const card = (game: (typeof games)[number], compact: boolean) => {
    const n = joined(game);
    return (
      <article
        key={game.id}
        className={`epci-tile flex flex-col gap-3 text-white ${compact ? "opacity-80" : ""}`}
        data-testid={`organizer-game-${game.title}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-limeball/90">{when(game.startsAt)}</p>
            <p className="mt-1 truncate text-lg font-extrabold leading-tight">{game.title}</p>
            <p className="mt-0.5 truncate text-sm text-white/60">
              {game.city} · {game.club}
            </p>
          </div>
          <StatusBadge type="game" status={game.status} testId={statusTestId(game.status)} />
        </div>
        {compact ? null : (
          <div className="epci-tile-inset flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-white/60">Players</span>
            <span className="epci-led text-lg leading-none">
              {n}/{game.maxPlayers}
            </span>
          </div>
        )}
        <Link className="epci-cta epci-cta-dark min-h-[44px] rounded-full px-4 text-sm" href={`/organizer/games/${game.id}`}>
          Manage Match
        </Link>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="epci-page-title">Manage Games</h1>
        <Link className="epci-cta epci-cta-lime min-h-[44px] rounded-full px-5 text-sm" href="/organizer/games/new" data-testid="new-game-link">
          Create Game
        </Link>
      </div>
      {searchParams.deleted ? <p className="epci-alert-success" data-testid="organizer-success">Game deleted.</p> : null}
      {upcoming.length ? (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-limeball">
            <span className="h-1.5 w-1.5 rounded-full bg-limeball" aria-hidden="true" />
            Upcoming · {upcoming.length}
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{upcoming.map((g) => card(g, false))}</div>
        </section>
      ) : null}
      {past.length ? (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-white/50">
            <span className="h-1.5 w-1.5 rounded-full bg-white/40" aria-hidden="true" />
            Past · {past.length}
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{past.map((g) => card(g, true))}</div>
        </section>
      ) : null}
      {!games.length ? <EmptyState message="No upcoming matches" className="m-4" /> : null}
    </div>
  );
}

function statusTestId(status: string) {
  if (status === "COMPLETED") return "match-badge-Completed";
  if (status === "CANCELLED") return "match-badge-Cancelled";
  if (status === "EXPIRED") return "match-badge-Expired";
  if (status === "FULL") return "match-badge-Full";
  return "game-status";
}

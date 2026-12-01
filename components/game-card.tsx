import Link from "next/link";
import { Prisma } from "@prisma/client";
import { joinGameAction } from "@/app/actions";
import { LocationMaps } from "@/components/location-maps";
import { StatusBadge } from "@/components/status-badge";
import { SubmitButton } from "@/components/submit-button";
import { getEffectiveMatchStatus, getMatchActionState, type MatchAction, type MatchBadge } from "@/lib/action-states";
import { formatLevelRange, isLevelInRange, levelMismatchMessage } from "@/lib/levels";
import { formatMoney } from "@/lib/pricing";
import { ParticipationStatus } from "@/lib/statuses";
import { translate, translateLabel, type Lang } from "@/lib/dictionaries";
import { cityLabel } from "@/lib/cities";
import { getLang } from "@/lib/server-i18n";

type GameCardProps = {
  game: {
    id: string;
    title: string;
    startsAt: Date;
    city: string;
    club: string;
    address: string;
    maxPlayers: number;
    pricePerPlayer: Prisma.Decimal.Value;
    minLevel: number;
    maxLevel: number;
    organizerId: string;
    status: string;
    courtBooked?: boolean;
    guestCount?: number;
    participations: { userId: string; status: string }[];
  };
  currentUserId?: string;
  currentUserRole?: string;
  userLevel?: number;
};

export function GameCard({ game, currentUserId, currentUserRole, userLevel }: GameCardProps) {
  const joined = game.participations.filter((p) =>
    ([ParticipationStatus.JOINED, ParticipationStatus.PLAYED, ParticipationStatus.NO_SHOW] as readonly string[]).includes(p.status)
  ).length + (game.guestCount ?? 0);
  const currentParticipation = currentUserId ? game.participations.find((p) => p.userId === currentUserId) : null;
  const levelMatches = userLevel === undefined || isLevelInRange(userLevel, game.minLevel, game.maxLevel);
  const levelError = userLevel !== undefined && !levelMatches ? levelMismatchMessage(userLevel, game.minLevel, game.maxLevel) : null;
  const actionState = getMatchActionState({
    currentParticipationStatus: currentParticipation?.status,
    currentUserId,
    gameId: game.id,
    gameStatus: game.status,
    isLoggedIn: Boolean(currentUserId),
    organizerId: game.organizerId,
    startsAt: game.startsAt,
    userRole: currentUserRole
  });
  const effectiveStatus = getEffectiveMatchStatus(game);
  const lang = getLang();
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key);

  const dateText = `${new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(game.startsAt)} · ${new Intl.DateTimeFormat("en-US", { timeStyle: "short" }).format(game.startsAt)}`;

  // Bento tile (design shared with the production app): status and level as
  // chips, title, date and place with icons, then the two numbers that decide
  // "do I go" — price and seats — as scoreboard digits in inset boxes.
  return (
    <article className="epci-tile group flex flex-col text-white" data-testid={`game-card-${game.title}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <StatusBadge type="game" status={effectiveStatus} testId={statusTestId(effectiveStatus)} lang={lang} />
          <span className="epci-chip bg-[#1d2622] text-white/85" title={t("game.level")}>
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 18v-4M12 18V9M18 18V5" /></svg>
            {formatLevelRange(game.minLevel, game.maxLevel)}
          </span>
        </div>
        {game.courtBooked ? (
          <span className="epci-chip bg-[#3ec98a]/15 text-[#6ee0aa]">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
            {t("court.chip")}
          </span>
        ) : null}
      </div>

      <h2 className="mt-2.5 text-lg font-extrabold leading-tight sm:text-xl">
        <Link href={`/games/${game.id}`} className="transition hover:text-limeball" data-testid={`game-title-${game.title}`}>
          {game.title}
        </Link>
      </h2>
      <p className="mt-2 flex items-center gap-2 text-sm text-white/75">
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-white/60" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
        {dateText}
      </p>
      <LocationMaps city={cityLabel(game.city, lang) || game.city} address={game.address} className="mt-1" />

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="epci-tile-inset flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-white/60">{t("game.price")}</span>
          <span className="epci-led text-[22px] leading-none">₪{formatMoney(game.pricePerPlayer)}</span>
        </div>
        <div className="epci-tile-inset flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-white/60">{t("game.players")}</span>
          <span className="epci-led text-[22px] leading-none" data-testid="joined-count">
            {joined}/{game.maxPlayers}
          </span>
          <SeatStrip joined={joined} total={game.maxPlayers} />
        </div>
      </div>

      {actionState.badges.length ? (
        <div className="mt-3">
          <MatchBadges badges={actionState.badges} lang={lang} />
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        {actionState.actions.map((action) => (
          <GameAction key={`${action.kind}-${action.label}`} action={action} gameId={game.id} testId={`join-${game.title}`} disabled={action.kind === "join" && !levelMatches} lang={lang} />
        ))}
      </div>
      {actionState.actions.some((action) => action.kind === "join") && levelError ? <LevelMismatchWarning message={levelError} title={t("game.mismatch_title")} /> : null}
    </article>
  );
}

/** Seats as segments: 3/4 is visibly one dark seat. */
function SeatStrip({ joined, total }: { joined: number; total: number }) {
  const cells = Math.min(Math.max(total, 1), 12);
  return (
    <div className="mt-0.5 flex gap-1" aria-hidden="true">
      {Array.from({ length: cells }, (_, i) => (
        <span key={i} className={`h-1.5 flex-1 rounded-full ${i < joined ? "bg-limeball" : "bg-white/10"}`} />
      ))}
    </div>
  );
}

function LevelMismatchWarning({ message, title }: { message: string; title: string }) {
  return (
    <div className="epci-alert-warning mt-3 px-3 py-2" data-testid="level-mismatch-warning">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-xs leading-5 text-amber-200">{message}</p>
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

function MatchBadges({ badges, lang }: { badges: MatchBadge[]; lang: Lang }) {
  if (!badges.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map((badge) => (
        <span
          key={badge.label}
          className={`epci-chip ${
            badge.tone === "success" ? "bg-court/15 text-court" : badge.tone === "warning" ? "bg-amber-400/15 text-amber-200" : "bg-white/[0.06] text-white/65"
          }`}
          data-testid={`match-badge-${badge.label}`}
        >
          {translateLabel(lang, badge.label)}
        </span>
      ))}
    </div>
  );
}

function GameAction({ action, disabled = false, gameId, testId, lang }: { action: MatchAction; disabled?: boolean; gameId: string; testId: string; lang: Lang }) {
  if (action.kind === "link") {
    return (
      <Link className="epci-cta epci-cta-dark min-h-[44px] flex-1 whitespace-nowrap rounded-full px-4 text-sm" href={action.href ?? "#"} data-testid={action.label === "View Details" ? `details-${gameId}` : testId}>
        {translateLabel(lang, action.label)}
      </Link>
    );
  }
  return (
    <form action={joinGameAction} className="flex-1 whitespace-nowrap">
      <input type="hidden" name="gameId" value={gameId} />
      <SubmitButton
        className="epci-cta epci-cta-lime min-h-[44px] w-full rounded-full px-4 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled}
        label={translateLabel(lang, action.label)}
        testId={testId}
      />
    </form>
  );
}

"use client";

import { useI18n, type Lang } from "@/lib/i18n";

const order: Lang[] = ["ru", "en"];

/** Compact RU/EN switch for the header. */
export function LangToggle() {
  const { lang, setLang } = useI18n();

  return (
    <div
      className="inline-flex min-h-[40px] items-center rounded-full bg-[#141a17] p-1 text-xs font-bold"
      role="group"
      aria-label="Language"
    >
      {order.map((code) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLang(code)}
            aria-pressed={active}
            className={[
              "min-h-[32px] min-w-9 rounded-full px-2.5 uppercase tracking-wide outline-none transition focus-visible:ring-2 focus-visible:ring-limeball/70",
              active
                ? "bg-limeball text-court-dark"
                : "text-white/65 hover:text-white"
            ].join(" ")}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}

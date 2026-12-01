/**
 * The brand palette, in one place.
 *
 * These values were living in two places at once. Tailwind knew `limeball` as
 * #9cff1a; twenty-eight call sites — the ranking board, the tournament cards,
 * every SVG stroke and inline style, all the places a Tailwind class cannot
 * reach — wrote #cdf24a by hand. Two limes, side by side, on the same screen:
 * a button one shade, the number it sits under another. Nothing looks unfinished
 * quite as reliably as a brand colour that is almost the same as itself. The
 * mint had the same problem (#35c99f against #3ec98a), and the two surfaces were
 * hardcoded copies of tokens that already existed.
 *
 * The softer lime won, not the older one: #cdf24a is what the most recently
 * designed screen uses, it holds up better against a near-black background, and
 * it keeps the contrast that #9cff1a had against `court-dark` text.
 *
 * tailwind.config.ts imports this file, so the utility classes and the inline
 * styles cannot drift apart again. No imports of its own on purpose — the
 * Tailwind config is loaded outside the app's module resolution, and a path
 * alias here would break the build rather than a component.
 */

/** Primary accent. Pairs with COURT_DARK text when used as a fill. */
export const LIME = "#cdf24a";
/** Secondary accent — trends, rises, "this went well". */
export const COURT = "#3ec98a";
/** Text and fills on top of a lime or mint surface. */
export const COURT_DARK = "#07150d";
/** Page background. */
export const MIST = "#0a100d";
/** Card and panel surface, one step up from the page. */
export const PORCELAIN = "#10241b";
/** Hairline between rows and around cards. */
export const LINE = "#264032";
/** Body text. */
export const INK = "#e8efe9";
/** Soft mint surface for chips and badges. */
export const COURT_SOFT = "#15311f";

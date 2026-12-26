import { hasModule } from "@/lib/tiers";
import type {
  Audience,
  AudienceSectionKey,
  GuestGroup,
  GuestListEntry,
  PrivateSection,
  WeddingConfig,
} from "@/types/wedding";

/** Query-string key that carries a guest or group invite code. */
export const INVITE_PARAM = "invite";

export const DEFAULT_GREETING = "We saved a seat just for you.";

// No 0/O/1/I/L so codes survive being read aloud or typed from a printed card.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

/**
 * Cryptographically random invite code (31^8 ≈ 8.5e11 combinations).
 * Rejection sampling keeps the distribution uniform across the alphabet.
 */
export function generateInviteCode(taken?: Set<string>): string {
  const limit = 256 - (256 % CODE_ALPHABET.length);
  for (;;) {
    const bytes = new Uint8Array(CODE_LENGTH * 2);
    crypto.getRandomValues(bytes);
    let code = "";
    for (const b of bytes) {
      if (b >= limit) continue;
      code += CODE_ALPHABET[b % CODE_ALPHABET.length];
      if (code.length === CODE_LENGTH) break;
    }
    if (code.length === CODE_LENGTH && !taken?.has(code)) return code;
  }
}

/** Canonical form for comparing typed codes ("abcd-efgh " → "ABCDEFGH"). */
export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Human-friendly display: ABCD-EFGH. */
export function formatCode(code: string): string {
  return code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}

export function inviteUrl(origin: string, slugOrId: string, code: string): string {
  return `${origin}/wedding/${encodeURIComponent(slugOrId)}?${INVITE_PARAM}=${code}`;
}

// ─── Invitee ─────────────────────────────────────────────────────────────────

/** Who is viewing the site, resolved from an invite code, name lookup, or owner preview. */
export interface Invitee {
  kind: "guest" | "group";
  /** Guest id or group id. Used as a React key to reset forms on change. */
  id: string;
  code: string;
  displayName: string;
  groupIds: string[];
  guestId?: string;
  partySize?: number;
}

export function inviteeFromGuest(guest: GuestListEntry): Invitee {
  return {
    kind: "guest",
    id: guest.id,
    code: guest.inviteCode,
    displayName: guest.name,
    groupIds: guest.groupIds,
    guestId: guest.id,
    partySize: guest.partySize,
  };
}

export function inviteeFromGroup(group: GuestGroup): Invitee {
  return {
    kind: "group",
    id: group.id,
    code: group.inviteCode,
    displayName: group.name,
    groupIds: [group.id],
  };
}

export function findInviteeByCode(
  input: string,
  guests: GuestListEntry[],
  groups: GuestGroup[]
): Invitee | null {
  const code = normalizeCode(input);
  if (!code) return null;
  const guest = guests.find((g) => g.inviteCode === code);
  if (guest) return inviteeFromGuest(guest);
  const group = groups.find((g) => g.inviteCode === code);
  return group ? inviteeFromGroup(group) : null;
}

// ─── Audience + config personalization ──────────────────────────────────────

export const emptyAudience = (): Audience => ({ groupIds: [], guestIds: [] });

export function isAudienceEmpty(a?: Audience): boolean {
  return !a || (a.groupIds.length === 0 && a.guestIds.length === 0);
}

export function isInAudience(a: Audience | undefined, invitee: Invitee | null): boolean {
  if (!a || !invitee) return false;
  if (invitee.guestId && a.guestIds.includes(invitee.guestId)) return true;
  return invitee.groupIds.some((id) => a.groupIds.includes(id));
}

export function isPersonalized(config: { tier?: WeddingConfig["tier"] | string }): boolean {
  return hasModule(config, "personalization");
}

/**
 * The config with every module the package doesn't include switched off, so
 * templates only need their usual `isSectionVisible` / music checks. Locked
 * content is kept in the config (it comes back on upgrade), just not shown.
 */
export function applyPackage(config: WeddingConfig): WeddingConfig {
  const locked: AudienceSectionKey[] = [];
  if (!hasModule(config, "entourage")) locked.push("weddingParty");
  if (!hasModule(config, "gallery")) locked.push("gallery");
  if (!hasModule(config, "faq")) locked.push("faq");
  if (!hasModule(config, "guestbook")) locked.push("guestbook");
  const music = hasModule(config, "music");
  const gallery = hasModule(config, "gallery");
  if (locked.length === 0 && music) return config;
  const visibility = { ...(config.sectionVisibility ?? {}) };
  for (const key of locked) visibility[key] = false;
  return {
    ...config,
    sectionVisibility: visibility,
    ...(music ? {} : { musicTrackId: "none", musicCustomUrl: "" }),
    // Several templates also use gallery photos in the story or hero, so locked photos are removed, not just hidden.
    ...(gallery ? {} : { galleryImageUrls: [], galleryAlbums: undefined }),
    ...(hasModule(config, "entourage") ? {} : { weddingParty: [] }),
    ...(hasModule(config, "faq") ? {} : { faq: [] }),
  };
}

/** Most extra guests a single response can name (matches the party-size cap of 20). */
export const MAX_ADDITIONAL_GUESTS = 19;

/**
 * How many extra guests this viewer may bring. A guest identified on a Personalized
 * site gets `partySize - 1` whatever the site-wide plus-one setting, so a couple can
 * privilege specific guests with more seats (and keep everyone else solo). Everyone
 * else (non-Premium sites, group links, unidentified visitors) gets the site-wide plus-one:
 * 1 if allowed, otherwise 0.
 */
export function plusOneAllowance(config: WeddingConfig, invitee: Invitee | null): number {
  if (isPersonalized(config) && invitee?.kind === "guest") return guestAllowance(invitee.partySize);
  return config.allowPlusOne ? 1 : 0;
}

/** Extra guests a guest with this party size may name. */
export function guestAllowance(partySize: number | undefined): number {
  return Math.max(0, Math.min(MAX_ADDITIONAL_GUESTS, (partySize ?? 1) - 1));
}

/**
 * The config as this invitee should see it: audience-restricted sections are
 * hidden for everyone outside the audience, and an identified guest's plus-one
 * field follows their party size (solo = none, larger = extra guests). Modules
 * outside the package are switched off first (`applyPackage`); configs without
 * personalization stop there.
 */
export function personalizeConfig(source: WeddingConfig, invitee: Invitee | null): WeddingConfig {
  const config = applyPackage(source);
  if (!isPersonalized(config)) return config;
  const visibility = { ...(config.sectionVisibility ?? {}) };
  const audiences = Object.entries(config.sectionAudiences ?? {}) as [AudienceSectionKey, Audience][];
  for (const [key, audience] of audiences) {
    if (!isAudienceEmpty(audience) && !isInAudience(audience, invitee)) visibility[key] = false;
  }
  const identifiedGuest = invitee?.kind === "guest";
  return {
    ...config,
    sectionVisibility: visibility,
    allowPlusOne: identifiedGuest ? (invitee.partySize ?? 1) > 1 : config.allowPlusOne,
  };
}

export function visiblePrivateSections(config: WeddingConfig, invitee: Invitee | null): PrivateSection[] {
  if (!isPersonalized(config) || !invitee) return [];
  return (config.privateSections ?? []).filter((s) => isInAudience(s.audience, invitee));
}

export function greetingFor(
  config: WeddingConfig,
  invitee: Invitee | null
): { name: string; message: string } | null {
  if (!isPersonalized(config) || !invitee) return null;
  const greeting = config.inviteGreeting;
  if (greeting && !greeting.enabled) return null;
  const partyNote = invitee.kind === "guest" && (invitee.partySize ?? 1) > 1 ? " & guests" : "";
  return {
    name: `${invitee.displayName}${partyNote}`,
    message: greeting?.message?.trim() || DEFAULT_GREETING,
  };
}

/** Remove a deleted group/guest id from every audience in a config. */
export function stripFromAudiences(
  config: WeddingConfig,
  removed: { groupId?: string; guestId?: string }
): Pick<WeddingConfig, "privateSections" | "sectionAudiences"> {
  const strip = (a: Audience): Audience => ({
    groupIds: a.groupIds.filter((id) => id !== removed.groupId),
    guestIds: a.guestIds.filter((id) => id !== removed.guestId),
  });
  const sectionAudiences = Object.fromEntries(
    Object.entries(config.sectionAudiences ?? {}).map(([k, a]) => [k, strip(a as Audience)])
  ) as WeddingConfig["sectionAudiences"];
  return {
    privateSections: config.privateSections?.map((s) => ({ ...s, audience: strip(s.audience) })),
    sectionAudiences,
  };
}

// ─── Name lookup ──────────────────────────────────────────────────────────────
// Names match exactly once they're tidied up, never by guesswork: a partial word
// ("Ana Cru") or a typo is not a name on the list. Mirrored in SQL by
// app.normalize_name / app.name_score (db/migrations/0014_strict_name_matching.sql,
// leading titles from 0015_name_titles.sql).

/** Letters NFD doesn't split into a base letter and an accent. */
const SPECIAL_LETTERS: Record<string, string> = { æ: "ae", œ: "oe", ø: "o", ß: "ss", đ: "d", ð: "d", ł: "l", þ: "th", ı: "i" };
/** Generational suffixes guests often leave off (or add): "Jose Rizal Jr." = "Jose Rizal". */
const NAME_SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv"]);

/**
 * "  José  Muñoz-O'Brien Jr. " → "jose munoz obrien jr". Accents and ñ fold to
 * plain letters, apostrophes drop, other punctuation becomes a space.
 */
export function normalizeName(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // "José" → "jose", "Muñoz" → "munoz"
    .toLowerCase()
    .replace(/[æœøßđðłþı]/g, (c) => SPECIAL_LETTERS[c] ?? c)
    .replace(/['’`´]/g, "") // "O'Brien" → "obrien"
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Titles a name may start with, which guests usually leave off (or add):
 * "Aiah Canchila" = "Ptra. Aiah Canchila". Only leading ones are dropped.
 */
const NAME_TITLES = new Set([
  "mr", "mrs", "ms", "miss", "mx", "dr", "dra", "atty", "engr", "arch", "prof", "hon",
  "rev", "fr", "ptr", "ptra", "pastor", "ps", "bishop", "sir", "madam", "maam",
]);

const nameTokens = (normalized: string) => {
  const words = normalized.split(" ").filter((t) => t && !NAME_SUFFIXES.has(t));
  const first = words.findIndex((t) => !NAME_TITLES.has(t));
  // A name made only of titles keeps them, so it still has something to match.
  return first > 0 ? words.slice(first) : words;
};

/**
 * How well a typed name fits a name on the list (both normalized). Leading
 * titles (Mr., Ptra., Dr.…) and generational suffixes don't count on either side.
 *  1   the same name ("Dela Cruz" and "Delacruz" count as the same);
 *  0.9 the first and last name, middle names left out ("Maria Santos" → "Maria Clara Santos");
 *  0   anything else: a partial word, a typo, a first name alone.
 */
export function nameScore(query: string, candidate: string, opts: { firstNames?: boolean } = {}): number {
  const q = nameTokens(query);
  const c = nameTokens(candidate);
  if (!q.length || !c.length) return 0;
  if (q.join("") === c.join("")) return 1;
  if (q.length >= 2 && c.length >= 2 && q[0] === c[0]) {
    // What follows the first name must be the candidate's last name(s), in whole words.
    const rest = q.slice(1).join("");
    for (let k = 1; k < c.length; k++) if (c.slice(k).join("") === rest) return 0.9;
  }
  // First-name lookups: the whole words at the start of the name ("maria" or "maria clara").
  if (opts.firstNames && q.length < c.length && q.every((t, i) => t === c[i])) return 0.85;
  return 0;
}

const MATCH_THRESHOLD = 0.8;
const AMBIGUITY_MARGIN = 0.08;

export type NameMatch =
  | { status: "match"; guest: GuestListEntry }
  | { status: "needs-code" }
  | { status: "none" };

/**
 * Exact after tidying (accents, ñ, punctuation, spacing, Jr./Sr.), or first and
 * last name with middle names left out. No partial words or typos. When two
 * guests fit equally well (e.g. two "Maria Santos"), returns `needs-code` rather
 * than guess, and never reveals which names exist.
 */
export function matchGuestByName(query: string, guests: GuestListEntry[]): NameMatch {
  const match = matchByName(query, guests, (g) => g.name, (g) => g.id);
  return match.status === "match" ? { status: "match", guest: match.item } : match;
}

/**
 * The name matching behind `matchGuestByName`, over any list. Several names can
 * point at the same person (a guest and the plus-ones they named): `keyOf`
 * groups them, so they don't count as ambiguous with each other.
 */
export function matchByName<T>(
  query: string,
  items: T[],
  nameOf: (item: T) => string,
  keyOf: (item: T) => string,
  /** Also accept a first name (or nickname listed as one) on its own. */
  opts: { firstNames?: boolean } = {}
): { status: "match"; item: T } | { status: "needs-code" } | { status: "none" } {
  const q = normalizeName(query);
  // A first name or nickname can be short ("Jo"); a full name can't.
  if (q.length < (opts.firstNames ? 2 : 3)) return { status: "none" };
  const scored = items
    .map((item) => ({ item, score: nameScore(q, normalizeName(nameOf(item)), opts) }))
    .filter((x) => x.score >= MATCH_THRESHOLD)
    .sort((a, b) => b.score - a.score);
  if (scored.length === 0) return { status: "none" };
  const best = scored[0];
  const next = scored.find((x) => keyOf(x.item) !== keyOf(best.item));
  if (next && best.score - next.score < AMBIGUITY_MARGIN) return { status: "needs-code" };
  return { status: "match", item: best.item };
}

export type FindResult = { status: "found"; code: string } | { status: "needs-code" } | { status: "none" };

/**
 * "Find your invitation": in the `lookup` step the input is a name or a code
 * (anything that normalizes to 8 characters is tried as a code first); in the
 * `code` step only a code is accepted.
 */
export function findInvitation(
  input: string,
  step: "lookup" | "code",
  guests: GuestListEntry[],
  groups: GuestGroup[]
): FindResult {
  const tryCode = () => {
    const invitee = findInviteeByCode(input, guests, groups);
    return invitee ? ({ status: "found", code: invitee.code } as const) : null;
  };
  if (step === "code") return tryCode() ?? { status: "none" };
  const byCode = normalizeCode(input).length === 8 ? tryCode() : null;
  if (byCode) return byCode;
  const match = matchGuestByName(input, guests);
  return match.status === "match" ? { status: "found", code: match.guest.inviteCode } : match;
}

// ─── Open invitation (name typed in the RSVP form) ──────────────────────────

/**
 * A guest identified from the RSVP form on the open invitation. Carries only
 * what the form needs (never the invite code or other guests), so it doesn't
 * unlock private content the way an invite link does.
 */
export type OpenInviteMatch =
  | { status: "match"; guestId: string; allowance: number }
  | { status: "needs-code" }
  | { status: "none" };

/**
 * Looks up the guest typed into the RSVP form. Async so it can be backed by the
 * server (`public.match_open_invite` in db/migrations/0008) without changing callers.
 */
export interface GuestMatcher {
  byName(name: string): Promise<OpenInviteMatch>;
  byCode(code: string): Promise<OpenInviteMatch>;
}

export function isOpenInviteMatchingOn(config: Pick<WeddingConfig, "tier" | "openInviteMatching">): boolean {
  return isPersonalized(config) && config.openInviteMatching !== false;
}

/** Matcher over a guest list already on the client. Only guest codes count: a group code names nobody. */
export function localGuestMatcher(guests: GuestListEntry[]): GuestMatcher {
  const found = (g: GuestListEntry): OpenInviteMatch => ({
    status: "match",
    guestId: g.id,
    allowance: guestAllowance(g.partySize),
  });
  return {
    byName: async (name) => {
      const match = matchGuestByName(name, guests);
      return match.status === "match" ? found(match.guest) : match;
    },
    byCode: async (input) => {
      const code = normalizeCode(input);
      const guest = code ? guests.find((g) => g.inviteCode === code) : undefined;
      return guest ? found(guest) : { status: "none" };
    },
  };
}

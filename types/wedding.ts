export interface WeddingConfig {
  id: string;
  templateId: string;
  slug: string;
  status: "draft" | "published";
  /** Lowercased email of the buyer this purchase belongs to (mock auth). */
  ownerEmail?: string;

  // Step 1: Couple Info
  partner1Name: string;
  partner2Name: string;
  weddingDate: string; // ISO
  venueName: string;
  venueAddress: string;
  venueCity: string;
  /** Ceremony start, free text ("3:00 PM"). */
  ceremonyTime?: string;
  /** Pasted Google Maps link for the ceremony venue. Absent = searched from name and address. */
  venueMapUrl?: string;
  /** Reception venue. Absent or `sameAsCeremony` = held at the ceremony venue. */
  reception?: ReceptionInfo;
  /** Wedding hashtag, stored without the leading "#". */
  hashtag?: string;
  dressCode?: DressCode;

  // Step 2: Theme
  primaryColor: string; // hex
  accentColor: string; // hex
  themePresetId: string;

  // Step 3: Media
  heroImageUrl: string;
  /** Every gallery photo, in order. Kept as the union of `galleryAlbums` when albums are used. */
  galleryImageUrls: string[];
  /** Photos sorted into albums. Absent = all of `galleryImageUrls` are shown as one gallery. */
  galleryAlbums?: Partial<Record<GalleryAlbumKey, string[]>>;
  coupleStory: string;

  // Step 4: RSVP Settings
  rsvpDeadline: string; // ISO date
  mealOptions: string[];
  allowPlusOne: boolean;
  customQuestions: string[];

  // Step 5 (Music): ID of a built-in track, "custom", or "none"
  musicTrackId: string;
  // Only used when musicTrackId === "custom"
  musicCustomUrl: string;

  // ─── Redesign: richer published-site sections (all optional, V1 local) ───
  registryLinks?: RegistryLink[];
  travel?: TravelInfo;
  faq?: FaqItem[];
  weddingParty?: WeddingPartyMember[];
  entourageLayout?: EntourageLayout;
  schedule?: ScheduleEvent[];
  /** Footer contact details for guests with questions. */
  contact?: ContactInfo;
  socialLinks?: SocialLink[];

  // ─── Deeper customization ───
  /** Font pairing preset id (see data/fontPresets.ts); undefined = template default. */
  fontPresetId?: string;
  /** Per-section show/hide. Absent key = shown. */
  sectionVisibility?: Partial<Record<AudienceSectionKey, boolean>>;

  // ─── Tier ───
  /** Purchase tier. Absent = "essential". Read it through `configTier`, which maps legacy values. */
  tier?: Tier;

  // ─── Personalized Invitations (Premium tier only) ───
  /** Content blocks only the targeted groups/guests can see. */
  privateSections?: PrivateSection[];
  /** Sections restricted to an audience. Absent or empty audience = everyone. */
  sectionAudiences?: Partial<Record<AudienceSectionKey, Audience>>;
  /** Greeting shown over the hero when a guest opens their invitation. */
  inviteGreeting?: InviteGreeting;
  /** Show the "Find your invitation" name/code prompt on the public site. Default true. */
  inviteLookupEnabled?: boolean;
  /** Match the name typed in the RSVP form to the guest list (open invitation). Default true. */
  openInviteMatching?: boolean;
  /** Reception seating chart. Owner only; never sent to visitors. */
  seatingPlan?: SeatingPlan;
}

export type Tier = "essential" | "classic" | "premium";

/** Website modules that depend on the package (see lib/tiers.ts → TIER_MODULES). */
export type ModuleKey =
  | "entourage"
  | "gallery"
  | "music"
  | "faq"
  | "guestbook"
  | "qrCodes"
  | "invitationDownload"
  | "personalization"
  | "seating"
  | "sms";

export interface ReceptionInfo {
  sameAsCeremony: boolean;
  name: string;
  address: string;
  city: string;
  /** Free text ("6:00 PM"). */
  time?: string;
  /** Pasted Google Maps link. Absent = searched from name and address. */
  mapUrl?: string;
}

export interface DressCode {
  /** Short label, e.g. "Formal", "Garden semi-formal". */
  title: string;
  /** Guidance for guests: what to wear, what to avoid. */
  description?: string;
  /** Suggested colours, hex. */
  palette?: string[];
}

export type GalleryAlbumKey = "prenup" | "engagement" | "memories";

export interface ContactInfo {
  /** Who to contact, e.g. "Our coordinator, Ana". */
  name?: string;
  email?: string;
  phone?: string;
}

export type SocialPlatform = "instagram" | "facebook" | "tiktok" | "x" | "youtube" | "website";

export interface SocialLink {
  id: string;
  platform: SocialPlatform;
  url: string;
}

/** Which partner's side a guest (or entourage member) is on. */
export type GuestSide = "partner1" | "partner2";

/** How a table's name is drawn (`SeatingTable.labelMode`). */
export type TableLabelMode = "upright" | "along";

export interface SeatingTable {
  id: string;
  name: string;
  /** "arc" is a half-moon table (chairs on the curve only); "curve" is a bent serpentine banquet table. */
  shape: "round" | "rect" | "arc" | "curve";
  seats: number;
  /** Long tables only: which sides have chairs. 1 = one long side (head table), 4 = ends too. Default 2. */
  seatSides?: 1 | 2 | 4;
  /** Four-sided long tables: chairs at each end (the long sides get the rest, split evenly). */
  endSeats?: number;
  /** Curved tables: how far each bend turns, in degrees (30–180). Default 90. */
  sweep?: number;
  /** Curved tables: bend one way then back, like an S. Default false (a single arc). */
  sBend?: boolean;
  /** Short label shown on the table ("Family", "Kids", "VIP"). */
  tag?: string;
  /** Degrees clockwise. Default 0. */
  rotation?: number;
  /**
   * How the name is drawn on a rotated table: "upright" stays level on screen
   * (default), "along" turns with the table and uses its full length.
   */
  labelMode?: TableLabelMode;
  /**
   * Centre of the table. x is in plan units from the left wall (an 8-seat round is
   * ~10.6 wide); y is in steps of 0.625 units from the top wall. In the original
   * 16:10 room both read as a percentage of its width and height.
   */
  x: number;
  y: number;
}

/** Room features that aren't seated: stage, dance floor, grazing table, custom shapes… */
export type VenueElementKind =
  | "stage"
  | "danceFloor"
  /** Open floor guests walk on: an aisle, carpet runner or walkway. The table finder routes through it. */
  | "aisle"
  | "grazing"
  | "photobooth"
  | "bar"
  | "cake"
  | "music"
  | "buffet"
  | "gifts"
  | "entrance"
  | "ledWall"
  | "techBooth"
  | "coupleTable"
  | "welcome"
  | "dessert"
  | "lounge"
  | "kids"
  | "backdrop"
  | "restroom"
  | "exit"
  | "pillar"
  /** A wall or partition inside the room. The table finder never routes through it. */
  | "wall"
  | "custom";

/**
 * How a feature's name is drawn: "upright" stays level on screen (default),
 * "along" turns with the feature along its long side, "down" reads top to
 * bottom, "icon" shows only the feature's symbol.
 */
export type FeatureLabelMode = "upright" | "along" | "down" | "icon";

/** How guests look themselves up on the table finder (`SeatingPlan.finderLookup`). */
export type FinderLookup = "full" | "first" | "nickname";

export interface VenueElement {
  id: string;
  kind: VenueElementKind;
  label: string;
  shape: "rect" | "ellipse";
  /** Centre, measured like `SeatingTable.x` / `y`. */
  x: number;
  y: number;
  /** Size in plan units (the same scale as tables). */
  w: number;
  h: number;
  /** Degrees clockwise. Default 0. */
  rotation?: number;
  /** How the name is drawn. Default "upright". */
  labelMode?: FeatureLabelMode;
}

export interface SeatingPlan {
  tables: SeatingTable[];
  /** Venue features drawn under the tables. Absent on older plans. */
  elements?: VenueElement[];
  /** Guest list entry id → table id. A guest's whole party sits together. */
  assignments: Record<string, string>;
  /** Guest list entry id → side. Legacy: sides now live on the guest (`GuestListEntry.side`). */
  sides: Record<string, GuestSide>;
  /**
   * Guest list entry id → the chair their party starts at (0-based, numbered as
   * the planner shows them: clockwise from the top on round tables). The rest of
   * the party takes the next free chairs. Absent = placed automatically.
   */
  chairs?: Record<string, number>;
  /**
   * How guests look themselves up on the day-of table finder. "full" (default)
   * needs the full name; "first" and "nickname" accept the first word(s) of the
   * name on the guest list (so a nickname works when it's listed as the first name).
   */
  finderLookup?: FinderLookup;
  /**
   * Room size in plan units (about 15 cm each). Absent = the original 100 × 62.5
   * (about 15 × 9.4 m). Changing it never moves what's placed.
   */
  room?: { w: number; h: number };
  /**
   * @deprecated No longer read: the day-of "Find your table" page is open on every
   * published website with seating. Kept so stored plans still parse.
   */
  guestFinder?: boolean;
}

/** Sections that can be restricted to a group/guest audience. */
export type AudienceSectionKey = OptionalSectionKey | "story" | "gallery" | "rsvp";

/** Who can see a piece of personalized content. Matching any listed group or guest grants access. */
export interface Audience {
  groupIds: string[];
  guestIds: string[];
}

export type PrivateSectionKind = "text" | "photo" | "event";

export interface PrivateSection {
  id: string;
  kind: PrivateSectionKind;
  title: string;
  body: string;
  /** kind "photo" */
  photoUrl?: string;
  /** kind "event" */
  eventDate?: string; // ISO date
  eventTime?: string; // free-text, e.g. "7:00 PM"
  eventLocation?: string;
  audience: Audience;
}

export interface InviteGreeting {
  enabled: boolean;
  message: string;
}

/** Keys for the optional, couple-editable shared sections. */
export type OptionalSectionKey =
  | "schedule"
  | "weddingParty"
  | "travel"
  | "registry"
  | "faq"
  | "guestbook";

export interface RegistryLink {
  id: string;
  label: string; // e.g. "Amazon Registry", "Honeymoon Fund"
  url: string;
  note?: string;
}

export interface TravelInfo {
  accommodations: string; // free-text hotel block / notes
  directions: string;
  notes: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface WeddingPartyMember {
  id: string;
  name: string;
  role: string; // a preset from lib/entourage.ts ("Best Man", "Principal Sponsor", …) or custom text
  /** Whose side they stand with. Absent = not set (or both). */
  side?: GuestSide;
  photoUrl?: string;
  /** Parent and grandparent rows: the other person of the pair. `name` is listed first. */
  name2?: string;
  /** Relationship to the couple, e.g. "Bride's sister", "College roommate". */
  relationship?: string;
  /** A short description or personal message from them. */
  message?: string;
}

export type EntourageColumns = 1 | 2 | 3;

/**
 * How parent and grandparent pairs read: "titled" = "Mr. & Mrs. Rafael Dizon",
 * "full" = "Rafael Dizon & Maria Santos Dizon".
 */
export type ParentNameStyle = "titled" | "full";

export interface EntourageLayout {
  /** Category id (lib/entourage.ts) → columns. Absent = the template's own layout. */
  columns?: Partial<Record<string, EntourageColumns>>;
  /** Absent = "titled". */
  parentNames?: ParentNameStyle;
}

export interface ScheduleEvent {
  id: string;
  time: string; // free-text, e.g. "4:00 PM"
  title: string;
  description?: string;
}

export interface RSVPEntry {
  id: string;
  weddingId: string; // WeddingConfig.id this response belongs to
  guestName: string;
  email?: string;
  phone?: string;
  attending: boolean;
  mealChoice?: string;
  /** Allergies or dietary needs, free text. */
  dietaryRestrictions?: string;
  plusOne: boolean;
  plusOneName?: string;
  /** Extra guests this response brings. Absent on older entries = `plusOne ? 1 : 0`. */
  additionalGuests?: number;
  /** Names of the extra guests, when given. */
  additionalGuestNames?: string[];
  message?: string; // wishes / note to the couple
  /** Guest-list entry this response was linked to (invite link or name match). */
  guestId?: string;
  submittedAt: string; // ISO
}

/** A public well-wish left by a guest on the published site. */
export interface GuestbookEntry {
  id: string;
  weddingId: string;
  name: string;
  message: string;
  createdAt: string; // ISO
}

/** A guest the couple has invited (managed from the dashboard). */
export interface GuestListEntry {
  id: string;
  weddingId: string;
  name: string;
  email?: string;
  /** Mobile number for texting the invitation (Premium), as entered. */
  phone?: string;
  /**
   * Total seats for this invitation, the guest included. 1 = just them; 2+ includes
   * plus-ones/family. On Personalized sites a guest can name `partySize - 1` extra guests.
   */
  partySize: number;
  status: "invited" | "attending" | "declined" | "pending";
  /** Whose side the guest is on. Absent = not set. */
  side?: GuestSide;
  note?: string;
  groupIds: string[];
  /** Hard-to-guess code used for the personal invite link and code entry. */
  inviteCode: string;
  createdAt: string; // ISO
}

/** A named set of guests (Family, Entourage, …) with its own shared invite link. */
export interface GuestGroup {
  id: string;
  weddingId: string;
  name: string;
  inviteCode: string;
  createdAt: string; // ISO
}

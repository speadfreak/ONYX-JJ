import "server-only";
import { db } from "@/lib/db";
import { projects as fallbackProjects, type Project, type ProjectTag } from "@/lib/data/projects";

/**
 * Server-side content layer — the single gateway between the database and
 * every public page. Falls back to the hardcoded v1 data if the DB is empty
 * or unreachable, so the site can never blank out.
 */

export interface SocialLink {
  label: string;
  platform: string;
  href: string;
  note: string;
}

export interface SiteSettings {
  liveStatus: boolean;
  liveUrl: string;
  audioEnabled: boolean;
  videoEnabled: boolean;
  socials: SocialLink[];
  profileImage: string;
  ambientAudio: string;
  heroVideo: string;
  heroPoster: string;
  nowContent: string;
  nowUpdatedAt: string | null;
  /** v3 — personally-curated market note shown near the Market Pulse widget */
  marketBias: string;
  /** Footer trust chip — availability line editable from /admin/settings */
  availabilityStatus: string;
}

export interface HomeContentData {
  kicker: string;
  headlineLine1: string;
  headlineLine2: string;
  roles: string[];
  subheadline: string;
  ctaPrimaryLabel: string;
  ctaPrimaryHref: string;
  ctaSecondaryLabel: string;
  ctaSecondaryHref: string;
  stats: { to: number; suffix?: string; label: string }[];
  featuredHeading: string;
  featuredSubheading: string;
}

export interface TestimonialData {
  id: string;
  name: string;
  role: string;
  quote: string;
  photo: string | null;
}

export interface PostListItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  coverImage: string | null;
  readingMinutes: number;
  publishedAt: string | null;
}

export interface PostFull extends PostListItem {
  content: string;
}

export interface CaseStudySection {
  title: string;
  body: string;
  /** Demo/mockup ids injected after the body: "orderFlow"|"ticket"|"broadcast"|"cot"|"tutor"|"checkin"|"stack" */
  demos: string[];
  statBar?: { accent: "gold" | "mint" | "ice"; stats: { value: string; label: string }[] } | null;
}

export interface CaseStudyData {
  sections: CaseStudySection[];
  stack: string[];
}

// ── Defaults (used when DB rows are missing / DB unreachable) ───────────

const DEFAULT_SOCIALS: SocialLink[] = [
  // PLACEHOLDER LINKS — edit from /admin/settings once real URLs exist
  { label: "GitHub", platform: "GitHub", href: "#", note: "Repos" },
  { label: "LinkedIn", platform: "LinkedIn", href: "#", note: "Career" },
  { label: "Twitch", platform: "Twitch", href: "#", note: "Live desk" },
  { label: "Telegram", platform: "Telegram", href: "#", note: "Community" },
];

const DEFAULT_HOME: HomeContentData = {
  kicker: "JJ ONYX — Est. Addis Ababa",
  headlineLine1: "JOSEPH",
  headlineLine2: "JAMES",
  roles: ["Fullstack Developer", "Forex Trader", "Forex Streamer", "Founder"],
  subheadline: "I build real-time systems, trade the markets live, and stream the whole story — from Addis Ababa outward.",
  ctaPrimaryLabel: "Enter the story",
  ctaPrimaryHref: "/about",
  ctaSecondaryLabel: "Start a project",
  ctaSecondaryHref: "/contact",
  stats: [
    { to: 4, label: "Major systems shipped" },
    { to: 15, suffix: "+", label: "Real-time interfaces & portals" },
    { to: 2, label: "Disciplines — Dev × Trading" },
  ],
  featuredHeading: "Systems that run *real operations.*",
  featuredSubheading:
    "Four production builds — a restaurant, a school, a trading desk, a classroom. Every one shipped, every one real.",
};

const DEFAULT_SETTINGS: SiteSettings = {
  liveStatus: false,
  liveUrl: "",
  audioEnabled: true,
  videoEnabled: true,
  socials: DEFAULT_SOCIALS,
  profileImage: "/images/jj-profile.jpg",
  ambientAudio: "/audio/ambient-theme.mp3",
  heroVideo: "",
  heroPoster: "/images/hero-bg.jpg",
  nowContent: "",
  nowUpdatedAt: null,
  marketBias: "Watching USD strength into the next CPI print — biased for pullbacks into London session.",
  availabilityStatus: "Available for select projects",
};

/**
 * Versioned case studies — the static fallback for slugs whose full case
 * study must render even on a host whose persistent DB predates the
 * project (Render never re-seeds, Vercel's SQLite is ephemeral). Tatari is
 * fully versioned here; the older flagships keep their DB-driven sections.
 */
const FALLBACK_CASE_STUDIES: Record<string, CaseStudyData> = {
  tatari: {
    stack: [
      "Next.js 16 App Router", "TypeScript strict", "Tailwind CSS 4",
      "Prisma 6 + PostgreSQL", "Framer Motion + Lenis", "RBAC + Zod", "Audit logging", "Vercel",
    ],
    sections: [
      {
        title: "The Problem",
        body: "Ethiopia's skilled workers — plumbers, electricians, masons, technicians — are the backbone of Addis Ababa, yet they're invisible. Work is found through word of mouth and Telegram groups; there are no verified records, no work history, no way for a customer to trust a stranger, and no pipeline for a business that needs ten hands by Monday.\n\nThe result: skilled people stay underpaid and underbooked, businesses hire slowly and blindly, and customers gamble on every booking.",
        demos: [],
        statBar: null,
      },
      {
        title: "The Solution",
        body: "Tatari (ታታሪ — \"the hardworking one\") is a three-sided marketplace with a simple promise: your skill is your strength. Workers register **free forever** and build a verified Work Passport. Businesses post jobs and run an applicant pipeline from applied to hired, with verification at the gate. Customers describe a service, collect quotes, book trusted professionals, confirm completion and review.\n\nFor workers who can't self-serve, Tatari Agents handle assisted registration — with audit-logged consent, so every account was created the honest way.",
        demos: [],
        statBar: {
          accent: "gold",
          stats: [
            { value: "3", label: "Sides — work, business, customer" },
            { value: "Free", label: "Forever, for workers" },
            { value: "100%", label: "Bilingual EN/አማ" },
          ],
        },
      },
      {
        title: "The System",
        body: "Five purpose-built apps over one verified-skill taxonomy: the worker app (matching with an explainable \"Why this match\", applications, bookings, alerts), the business app (job posting, applicant pipeline, verification, company settings), the customer app (requests, quotes, bookings, completion confirmation, reviews), the agent app, and a stealth-gated admin — `/admin` is a real 404 unless you arrive through its hash gate.\n\nBrowse is URL-synced with filters and pagination. And the platform is honest by design: payments are manually recorded (no fake success states), the AI assistant is rule-based until an LLM key exists, and SMS/email writes to a visible log channel.",
        demos: [],
        statBar: {
          accent: "mint",
          stats: [
            { value: "5", label: "Purpose-built apps" },
            { value: "1", label: "Shared skill taxonomy" },
            { value: "404", label: "What /admin shows strangers" },
          ],
        },
      },
      {
        title: "The Craft",
        body: "Tatari ships bilingual — full English/አማርኛ parity across **583/583 interface keys**, enforced by a parity script. The \"Rising Beam\" brand system has three logo concepts, full guidelines and a one-SVG icon pipeline that generates every favicon, PWA icon and iOS splash.\n\nOn phones it behaves like an app: glass bottom navigation, bottom sheets, sticky CTAs, haptics, a Lite mode and a true-black OLED theme.",
        demos: [],
        statBar: null,
      },
      {
        title: "The Stack",
        body: "Next.js 16 App Router on TypeScript strict, Tailwind CSS 4, Prisma 6 over PostgreSQL. Framer Motion + Lenis for motion, self-hosted Space Grotesk / Inter / Noto Sans Ethiopic. RBAC enforced server-side, Zod at every boundary, audit logging on sensitive actions. Deployed on Vercel against managed Postgres.",
        demos: ["stack"],
        statBar: {
          accent: "gold",
          stats: [
            { value: "Next 16", label: "App Router" },
            { value: "Postgres", label: "Prisma 6" },
            { value: "RBAC", label: "Server-enforced" },
            { value: "Vercel", label: "Deployment" },
          ],
        },
      },
    ],
  },
};

// ── Mappers ─────────────────────────────────────────────────────────────

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const VALID_TAGS: ProjectTag[] = ["Fullstack", "AI", "Real-Time", "Trading"];
const VALID_ACCENTS = ["gold", "mint", "ice"] as const;

function mapProject(row: {
  slug: string;
  title: string;
  amharic: string | null;
  tagline: string;
  hook: string;
  tags: string;
  year: string;
  role: string;
  image: string;
  accent: string;
  stats: string;
  liveUrl?: string | null;
  gallery?: string | null;
}): Project {
  return {
    slug: row.slug,
    title: row.title,
    amharic: row.amharic ?? undefined,
    tagline: row.tagline,
    hook: row.hook,
    tags: parseJson<string[]>(row.tags, []).filter((t): t is ProjectTag => VALID_TAGS.includes(t as ProjectTag)),
    year: row.year,
    role: row.role,
    image: row.image,
    accent: (VALID_ACCENTS as readonly string[]).includes(row.accent)
      ? (row.accent as Project["accent"])
      : "gold",
    stats: parseJson<{ value: string; label: string }[]>(row.stats, []),
    liveUrl: row.liveUrl ?? "",
    gallery: parseJson<string[]>(row.gallery, []),
  };
}

// ── Public readers ──────────────────────────────────────────────────────

/**
 * Merged work grid — versioned static data is the BASE list, DB rows overlay
 * it by slug (admin edits win), DB-only rows append in their natural order,
 * and an unpublished DB row hides its static twin (admin's off-switch).
 * This is what keeps new code-shipped projects (e.g. Tatari) visible on
 * hosts whose persistent DB was seeded before they existed — Render never
 * re-seeds and Vercel's SQLite is ephemeral, so DB-only listing would hide
 * anything newer than the last seed.
 */
export async function getProjects(): Promise<Project[]> {
  try {
    const rows = await db.project.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    });
    const bySlug = new Map(rows.map((r) => [r.slug, r]));
    const consumed = new Set<string>();
    const merged: Project[] = [];
    for (const fp of fallbackProjects) {
      const row = bySlug.get(fp.slug);
      if (!row) {
        merged.push(fp);
        continue;
      }
      consumed.add(fp.slug);
      if (row.published) merged.push(mapProject(row));
    }
    for (const row of rows) {
      if (!consumed.has(row.slug) && row.published) merged.push(mapProject(row));
    }
    return merged.length ? merged : fallbackProjects;
  } catch {
    return fallbackProjects;
  }
}

export async function getProjectBySlug(
  slug: string
): Promise<(Project & { caseStudy: CaseStudyData }) | undefined> {
  try {
    // No published filter: an explicit unpublish must HIDE the project,
    // not resurrect the static twin underneath it.
    const row = await db.project.findFirst({ where: { slug } });
    if (row) {
      if (!row.published) return undefined;
      return {
        ...mapProject(row),
        caseStudy: {
          sections: parseJson<CaseStudySection[]>(row.sections, []),
          stack: parseJson<string[]>(row.stack, []),
        },
      };
    }
  } catch {
    // fall through to static data
  }
  const fb = fallbackProjects.find((p) => p.slug === slug);
  return fb
    ? { ...fb, caseStudy: FALLBACK_CASE_STUDIES[slug] ?? { sections: [], stack: [] } }
    : undefined;
}

export async function getNextProjectSlug(slug: string): Promise<string> {
  const list = await getProjects();
  const idx = list.findIndex((p) => p.slug === slug);
  return list[(idx + 1) % list.length]?.slug ?? slug;
}

/**
 * Home hero stats must be { to: number, suffix?, label }. Legacy/buggy rows
 * (Task 12: the admin API once stored the project-shaped { value, label })
 * carry no usable number — those entries are dropped, and if NOTHING usable
 * survives we fall back to the bundled defaults instead of rendering zeros.
 */
function normalizeHomeStats(v: unknown): { to: number; suffix?: string; label: string }[] {
  if (!Array.isArray(v)) return [];
  const out: { to: number; suffix?: string; label: string }[] = [];
  for (const s of v) {
    if (typeof s !== "object" || s === null) continue;
    const rec = s as Record<string, unknown>;
    const label = typeof rec.label === "string" ? rec.label.trim().slice(0, 80) : "";
    if (!label) continue;
    const n = Number(rec.to);
    if (!Number.isFinite(n)) continue;
    const suffix =
      typeof rec.suffix === "string" && rec.suffix.trim() ? rec.suffix.trim().slice(0, 8) : undefined;
    out.push({ to: Math.max(0, Math.min(999_999, Math.round(n))), label, ...(suffix ? { suffix } : {}) });
  }
  return out;
}

export async function getHomeContent(): Promise<HomeContentData> {
  try {
    const row = await db.homeContent.findUnique({ where: { id: "home" } });
    if (!row) return DEFAULT_HOME;
    const stats = normalizeHomeStats(parseJson<unknown>(row.stats, null));
    return {
      kicker: row.kicker || DEFAULT_HOME.kicker,
      headlineLine1: row.headlineLine1 || DEFAULT_HOME.headlineLine1,
      headlineLine2: row.headlineLine2 || DEFAULT_HOME.headlineLine2,
      roles: parseJson<string[]>(row.roles, DEFAULT_HOME.roles),
      subheadline: row.subheadline || DEFAULT_HOME.subheadline,
      ctaPrimaryLabel: row.ctaPrimaryLabel || DEFAULT_HOME.ctaPrimaryLabel,
      ctaPrimaryHref: row.ctaPrimaryHref || DEFAULT_HOME.ctaPrimaryHref,
      ctaSecondaryLabel: row.ctaSecondaryLabel || DEFAULT_HOME.ctaSecondaryLabel,
      ctaSecondaryHref: row.ctaSecondaryHref || DEFAULT_HOME.ctaSecondaryHref,
      stats: stats.length ? stats : DEFAULT_HOME.stats,
      featuredHeading: row.featuredHeading || DEFAULT_HOME.featuredHeading,
      featuredSubheading: row.featuredSubheading || DEFAULT_HOME.featuredSubheading,
    };
  } catch {
    return DEFAULT_HOME;
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const row = await db.siteSetting.findUnique({ where: { id: "site" } });
    if (!row) return DEFAULT_SETTINGS;
    return {
      liveStatus: row.liveStatus,
      liveUrl: row.liveUrl,
      audioEnabled: row.audioEnabled,
      videoEnabled: row.videoEnabled,
      socials: parseJson<SocialLink[]>(row.socials, DEFAULT_SOCIALS),
      profileImage: row.profileImage || DEFAULT_SETTINGS.profileImage,
      ambientAudio: row.ambientAudio || DEFAULT_SETTINGS.ambientAudio,
      heroVideo: row.heroVideo,
      heroPoster: row.heroPoster || DEFAULT_SETTINGS.heroPoster,
      nowContent: row.nowContent,
      nowUpdatedAt: row.nowUpdatedAt ? row.nowUpdatedAt.toISOString() : null,
      marketBias: row.marketBias ?? "",
      availabilityStatus: row.availabilityStatus ?? "",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Footer trust chip: number of published case studies (never hardcoded). */
export async function getShippedProjectCount(): Promise<number> {
  // Same merge rules as the grid, so a code-shipped project counts even
  // when the persistent DB predates it.
  return (await getProjects()).length;
}

export async function getTestimonials(): Promise<TestimonialData[]> {
  try {
    const rows = await db.testimonial.findMany({
      where: { published: true },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    });
    return rows.map((r) => ({ id: r.id, name: r.name, role: r.role, quote: r.quote, photo: r.photo }));
  } catch {
    return [];
  }
}

export async function getPosts(): Promise<PostListItem[]> {
  try {
    const rows = await db.blogPost.findMany({
      where: { published: true },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    });
    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      category: r.category,
      excerpt: r.excerpt,
      coverImage: r.coverImage,
      readingMinutes: r.readingMinutes,
      publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
    }));
  } catch {
    return [];
  }
}

export async function getPostBySlug(slug: string): Promise<PostFull | undefined> {
  try {
    const r = await db.blogPost.findFirst({ where: { slug, published: true } });
    if (!r) return undefined;
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      category: r.category,
      excerpt: r.excerpt,
      coverImage: r.coverImage,
      readingMinutes: r.readingMinutes,
      publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
      content: r.content,
    };
  } catch {
    return undefined;
  }
}

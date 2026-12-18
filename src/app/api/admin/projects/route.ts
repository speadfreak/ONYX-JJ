import { db, ok, bad, asString, asBool, asStringArray, asStats, slugify, touched } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";

/** GET /api/admin/projects — full list (incl. drafts), ordered. */
export async function GET() {
  await requireAdmin();
  const projects = await db.project.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] });
  return ok({ projects });
}

/** POST /api/admin/projects — create a draft project. */
export async function POST(req: Request) {
  await requireAdmin();
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const title = asString(body.title).trim();
  if (!title) return bad("Title is required.");

  let slug = slugify(asString(body.slug).trim() || title);
  if (!slug) return bad("Slug is required.");

  /*
   * Slug de-duplication — NEVER fail on a clash. The New Project button
   * posts the bare title, so one abandoned "Untitled Project" draft used
   * to brick project creation forever ("a project with this slug already
   * exists"). Instead, walk -2, -3, … until a free slug is found; the
   * clashing row stays untouched in the list where it can be edited or
   * deleted.
   */
  let deduped = false;
  if (await db.project.findUnique({ where: { slug } })) {
    deduped = true;
    let n = 2;
    let candidate = `${slug}-${n}`;
    while (await db.project.findUnique({ where: { slug: candidate } })) {
      candidate = `${slug}-${++n}`;
    }
    slug = candidate;
  }

  const count = await db.project.count();

  const project = await db.project.create({
    data: {
      slug,
      title,
      amharic: asString(body.amharic).trim() || null,
      tagline: asString(body.tagline, "Short one-line hook for the card."),
      hook: asString(body.hook, taglineFallback()),
      tags: JSON.stringify(asStringArray(body.tags)),
      year: asString(body.year, String(new Date().getFullYear())),
      role: asString(body.role, "Founder & Engineer"),
      image: asString(body.image, "/images/hero-bg.jpg"),
      accent: ["gold", "mint", "ice"].includes(asString(body.accent)) ? asString(body.accent) : "gold",
      stats: asStats(body.stats),
      liveUrl: asString(body.liveUrl).trim(),
      gallery: JSON.stringify(asStringArray(body.gallery)),
      published: asBool(body.published, false),
      order: count,
    },
  });

  await touched(deduped ? `Created project (slug taken → ${slug})` : "Created project", project.title);
  return ok({ project }, { status: 201 });
}

function taglineFallback() {
  return "A few lines about what this system does and why it matters.";
}

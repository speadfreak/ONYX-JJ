import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyLayout } from "@/components/case-studies/shared/case-study-layout";
import { CaseStudyRenderer } from "@/components/case-studies/shared/case-study-renderer";
import { getProjectBySlug } from "@/lib/content";

/**
 * Tatari — flagship dedicated static route (takes precedence over the
 * dynamic [slug] segment). Rendering flows through getProjectBySlug, so it
 * uses the DB row when present and the fully-versioned static case study
 * when the host's DB predates the project (Render/Vercel).
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tatari (ታታሪ) — Ethiopia's Unified Skilled-Workforce Marketplace",
  description:
    "Workers free forever, businesses hire verified talent, customers book trusted pros — five purpose-built apps, one marketplace, bilingual EN/አማርኛ from day one. Live at tatari-gold.vercel.app.",
};

export default async function TatariPage() {
  const project = await getProjectBySlug("tatari");
  if (!project) notFound();

  return (
    <CaseStudyLayout project={project}>
      <CaseStudyRenderer project={project} />
    </CaseStudyLayout>
  );
}

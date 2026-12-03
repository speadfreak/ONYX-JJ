import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyLayout } from "@/components/case-studies/shared/case-study-layout";
import { CaseStudyRenderer } from "@/components/case-studies/shared/case-study-renderer";
import { getProjectBySlug } from "@/lib/content";

/**
 * DB-driven case studies. The four flagship projects keep their dedicated
 * static routes (they take precedence over this segment); every other
 * published project gets the full shared case-study experience here —
 * hero, live-site CTA, screenshot gallery and admin-authored sections.
 */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Selected Work" };
  return {
    title: `${project.title} — ${project.tagline}`,
    description: project.hook,
    openGraph: {
      title: `${project.title} — Case Study | JJ ONYX`,
      description: project.tagline,
      // og:image comes from the file-convention opengraph-image.tsx
      // (on-brand generated 1200×630 template) — do not override it here.
    },
  };
}

export default async function DynamicCaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  return (
    <CaseStudyLayout project={project} kicker="Case Study">
      <CaseStudyRenderer project={project} />
    </CaseStudyLayout>
  );
}

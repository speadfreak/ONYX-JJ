/**
 * JJ ONYX — central project data.
 * Single source of truth for the work index, home featured grid,
 * and cross-links between case studies.
 */

export type ProjectTag = "Fullstack" | "AI" | "Real-Time" | "Trading";

export interface ProjectStat {
  value: string;
  label: string;
}

export interface Project {
  slug: string;
  title: string;
  amharic?: string;
  /** One-line hook used on cards */
  tagline: string;
  /** Slightly longer description for case-study intros */
  hook: string;
  tags: ProjectTag[];
  year: string;
  role: string;
  /** Cover art — real screenshots live in /public/images/work/<slug>/ */
  image: string;
  accent: "gold" | "mint" | "ice";
  stats: ProjectStat[];
  /** Public deployed URL — "Visit Live" buttons render when present */
  liveUrl?: string;
  /** Real product screenshots — lightbox gallery on case studies */
  gallery?: string[];
}

export const projects: Project[] = [
  {
    slug: "tatari",
    title: "Tatari",
    amharic: "ታታሪ",
    tagline: "Ethiopia's unified skilled-workforce marketplace — starting in Addis Ababa.",
    hook: "Workers free forever, businesses hire verified talent, customers book trusted pros — five purpose-built apps, one marketplace, bilingual EN/አማርኛ from day one.",
    tags: ["Fullstack"],
    year: "2026",
    role: "Founder, Designer & Engineer",
    image: "/images/work/tatari/cover.webp",
    accent: "gold",
    stats: [
      { value: "5", label: "Purpose-built apps" },
      { value: "583/583", label: "EN/አማ i18n parity" },
      { value: "Free", label: "Forever, for workers" },
    ],
    liveUrl: "https://tatari-gold.vercel.app",
    gallery: ["/images/work/tatari/cover.webp"],
  },
  {
    slug: "tgs-restaurant-erp",
    title: "TG's Restaurant ERP",
    amharic: "ቲጂ ምግብ ቤት",
    tagline: "A real-time ERP running a delivery-only Ethiopian restaurant in Dubai.",
    hook: "From a WhatsApp voice note to the kitchen screen in seconds — seven connected portals, one live pipeline, zero paper.",
    tags: ["Fullstack", "Real-Time"],
    year: "2024",
    role: "Founder & Lead Engineer",
    image: "/images/project-tgs.png",
    accent: "gold",
    stats: [
      { value: "7", label: "Connected portals" },
      { value: "<1s", label: "Order sync" },
      { value: "24/7", label: "Live kitchen ops" },
    ],
  },
  {
    slug: "attendx",
    title: "ATTENDX⚡",
    tagline: "AI-powered attendance & student safety for schools.",
    hook: "Face, QR and fingerprint check-ins that tell a parent their child arrived — before the bell finishes ringing.",
    tags: ["AI", "Real-Time"],
    year: "2024",
    role: "Founder & Engineer",
    image: "/images/work/attendx/cover.webp",
    accent: "mint",
    stats: [
      { value: "3", label: "Check-in modes" },
      { value: "≤5s", label: "Parent alert time" },
      { value: "100%", label: "Automated SMS" },
    ],
    gallery: ["/images/work/attendx/cover.webp"],
  },
  {
    slug: "jj-nexus-pro",
    title: "JJ NEXUS PRO",
    tagline: "A forex trading & live-streaming powerhouse.",
    hook: "Browser-to-RTMP broadcasting, a phone-camera PWA, unified market data and quantitative COT research — one command center.",
    tags: ["Trading", "Real-Time"],
    year: "2024",
    role: "Creator & Engineer",
    image: "/images/project-nexus.png",
    accent: "ice",
    stats: [
      { value: "RTMP", label: "Browser → live" },
      { value: "Multi", label: "Data sources unified" },
      { value: "COT", label: "Signal models" },
    ],
  },
  {
    slug: "learnyx-academy",
    title: "Learnyx Academy",
    tagline: "AI-powered national exam prep for Ethiopian students.",
    hook: "AI tutors, live study rooms and XP that makes EHEEE preparation feel like leveling up a game.",
    tags: ["AI", "Fullstack"],
    year: "2025",
    role: "Founder & Engineer",
    image: "/images/project-learnyx.jpg",
    accent: "gold",
    stats: [
      { value: "AI", label: "Groq-powered tutoring" },
      { value: "Live", label: "Study rooms (LiveKit)" },
      { value: "XP", label: "Gamified consistency" },
    ],
  },
  {
    slug: "safari-academy",
    title: "Safari Academy",
    tagline: "The digital home of a six-campus school — “Your Kids, Our Kids.”",
    hook: "A 20-year-old institution, 6,000+ learners and six campuses, given one admissions-grade web presence: storytelling front section, application pipeline and a newsroom that the whole community actually reads.",
    tags: ["Fullstack"],
    year: "2026",
    role: "Fullstack Developer",
    image: "/images/work/safari-academy/cover.webp",
    accent: "gold",
    stats: [
      { value: "6", label: "Campuses online" },
      { value: "6,000+", label: "Learners served" },
      { value: "2005", label: "Legacy, digitized" },
    ],
    gallery: ["/images/work/safari-academy/cover.webp"],
  },
  {
    slug: "universe-medical-center",
    title: "Universe Medical Center",
    tagline: "Bilingual care platform for a two-branch medical center.",
    hook: "Compassionate care meets modern medical technology — an EN/አማርኛ platform where Addis Ababa & Ambo patients meet doctors, packages and one-tap appointment booking.",
    tags: ["Fullstack"],
    year: "2026",
    role: "Fullstack Developer",
    image: "/images/work/universe-medical-center/cover.webp",
    accent: "ice",
    stats: [
      { value: "2", label: "Branches — AA & Ambo" },
      { value: "EN/አማ", label: "Bilingual experience" },
      { value: "7k+", label: "Patients served" },
    ],
    gallery: ["/images/work/universe-medical-center/cover.webp"],
  },
  {
    slug: "enouement-2k27",
    title: "ÉNOUEMENT 2K27",
    tagline: "The Final Chapter — a senior class living its last year online.",
    hook: "A cinematic senior-year experience for the Class of 2027: the story, the moments, the gallery, the seniors, the graduation countdown — one stage where a class says goodbye loudly.",
    tags: ["Fullstack"],
    year: "2026",
    role: "Designer & Developer",
    image: "/images/work/enouement-2k27/cover.webp",
    accent: "mint",
    stats: [
      { value: "2027", label: "Class on a countdown" },
      { value: "Live", label: "Moments feed" },
      { value: "∞", label: "Memories archived" },
    ],
    gallery: [
      "/images/work/enouement-2k27/cover.webp",
      "/images/work/enouement-2k27/moment.webp",
    ],
  },
  {
    slug: "abem-addis-ababa",
    title: "ABEM Addis Ababa",
    tagline: "A luxe flame kitchen, ordering at street speed.",
    hook: "Flame-grilled burgers, wood-fired pizza and shawarma carved to order — wrapped in a dark-luxe storefront with online ordering, table reservations and a bilingual EN/አማ menu.",
    tags: ["Fullstack"],
    year: "2026",
    role: "Fullstack Developer",
    image: "/images/work/abem-addis-ababa/cover.webp",
    accent: "gold",
    stats: [
      { value: "24/7", label: "Online ordering" },
      { value: "1-tap", label: "Table reservation" },
      { value: "EN/አማ", label: "Bilingual menu" },
    ],
    gallery: ["/images/work/abem-addis-ababa/cover.webp"],
  },
];

export const featuredProjects = projects;

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function getNextProject(slug: string): Project {
  const idx = projects.findIndex((p) => p.slug === slug);
  return projects[(idx + 1) % projects.length];
}

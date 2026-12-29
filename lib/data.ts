/* ============================================================
   All site content lives here (and is editable live in Studio).
   Source: Sunny Modi's resume.
   ============================================================ */
export const DEFAULTS = {
  meta: { title: "Sunny Modi — Frontend Developer" },
  site: {
    showLogo: true,
    logo: "sunny.modi",
    year: "2026",
    footer: "Designed & built by hand with Next.js 16 + React 19.",
  },
  hero: {
    greeting: "Hi, I'm",
    first: "Sunny",
    last: "Modi",
    leadPre: "I build fast, polished",
    words: ["React apps", "Next.js products", "AI interfaces", "SaaS platforms"],
    leadPost: "from first pixel to production.",
    role: "Frontend Developer",
    location: "Mumbai, IN",
    years: "4+ yrs shipping",
    cta1: "See my projects",
    cta2: "Get in touch",
  },
  marquee: {
    items: ["React.js", "Next.js", "TypeScript", "Tailwind CSS", "Zustand", "TanStack Query", "Drizzle ORM", "Prisma", "Groq LLMs", "PWA"],
  },
  about: {
    eyebrow: "01 — About",
    title: "A bit <em>about me.</em>",
    big: 'Frontend developer who ships <span class="serif">whole products</span> — fast interfaces, plus the auth, data and payments behind them.',
    paras: [
      "4+ years building scalable web apps with React.js, Next.js and TypeScript, with a focus on performance, clean component architecture and AI features that feel native to the product.",
      "By day I build data-heavy internal tools and AI interfaces at Media.net. On the side I design and ship full-stack products of my own — Pocketways and TrackEzz.",
    ],
    facts: [
      ["Role", "Frontend Developer"],
      ["Based in", "Mumbai, India"],
      ["Currently", "UI Developer at Media.net"],
      ["Core stack", "React.js · Next.js · TypeScript"],
      ["Side projects", "Pocketways, TrackEzz"],
    ],
    stats: [
      { n: "4", s: "+", l: "Years of experience" },
      { n: "2", s: "", l: "Full-stack products live" },
      { n: "2", s: "", l: "AI assistants built" },
    ],
  },
  work: {
    eyebrow: "02 — Projects",
    title: "Personal <em>projects.</em>",
    items: [
      {
        title: "Pocketways", tags: ["Next.js 16", "AI", "PWA"], year: "2026", art: "waves", image: "/projects/pocketways.webp",
        summary: "A budget-first trip planner that ranks 43+ destinations from 22 home cities by cost, travel time and season. Includes Waymate, a Groq-powered trip assistant, group trips with live voting and cost splitting, and an admin dashboard.",
        stack: "Next.js 16, React 19, TypeScript, Tailwind CSS, Drizzle ORM, Neon Postgres, Auth.js, Zustand, Groq, PWA",
        metrics: [["Waymate", "AI trip planning assistant"], ["Multi-city", "Multi-stop route planning"], ["PWA", "Installable, with push alerts"]],
        links: [["Live site", "https://pocketways.vercel.app/"], ["GitHub", "https://github.com/sunnymodi291/pocketways"]],
      },
      {
        title: "TrackEzz", tags: ["SaaS", "Multi-tenant", "AI"], year: "2025", art: "grid", image: "/projects/trackezz.png",
        summary: "A multi-tenant project management platform with Kanban boards, sprint planning, custom workflows, RBAC and analytics. Ships a Groq-powered AI assistant, PAT-authenticated REST APIs, Paddle subscriptions and an MCP server for IDEs.",
        stack: "Next.js, TypeScript, Zustand, Prisma, PostgreSQL, Groq API, Paddle",
        metrics: [["RBAC", "Role-based access"], ["MCP", "IDE integration"], ["Paddle", "Subscriptions"]],
        links: [["Live site", "https://trackezz-webapp.vercel.app/"], ["GitHub", "https://github.com/sunnymodi291/trackezz-project-management-app"]],
      },
    ],
  },
  services: {
    eyebrow: "03 — Services",
    title: "What I <em>bring.</em>",
    items: [
      { t: "Frontend engineering", d: "Scalable, accessible React and Next.js apps in TypeScript, with clean component architecture and state that stays predictable.", tags: ["React 19", "Next.js", "TypeScript", "Tailwind"] },
      { t: "Full-stack delivery", d: "REST APIs, databases, auth, RBAC and payments — I take features from schema to deployed UI without hand-offs.", tags: ["Prisma", "Drizzle", "Auth.js", "Postgres"] },
      { t: "AI-powered interfaces", d: "LLM features grounded in real app data: assistants, natural-language search, rate limits and usage monitoring.", tags: ["Groq", "LLM", "MCP"] },
      { t: "Performance & PWA", d: "Profiling, caching and rendering strategy that make data-heavy tools fast — plus installable PWAs with push and offline.", tags: ["Core Web Vitals", "PWA", "Vitest"] },
    ],
  },
  stack: {
    eyebrow: "04 — Skills",
    title: "What I <em>work with.</em>",
    blurb: "The tools I use every day to ship production apps — and the ones I reach for when a project needs more.",
    core: [
      { n: "React.js", d: "Component-driven UIs, hooks and state that stays predictable." },
      { n: "Next.js", d: "App Router, SSR/SSG and full-stack features in one codebase." },
      { n: "TypeScript", d: "End-to-end typed from API contracts to components." },
      { n: "Tailwind CSS", d: "Utility-first, responsive and consistent design systems." },
    ],
    groups: [
      { h: "Languages", items: ["JavaScript (ES6+)", "TypeScript", "HTML5", "CSS3"] },
      { h: "Frameworks & libraries", items: ["React.js", "Next.js", "Zustand", "TanStack Query", "Tailwind CSS", "Bootstrap", "jQuery"] },
      { h: "Backend & data", items: ["REST APIs", "Prisma", "Drizzle ORM", "Auth.js", "PostgreSQL", "NeonDB"] },
      { h: "Tools & platforms", items: ["Vite", "Git", "GitHub", "Postman", "Vercel", "Vitest"] },
      { h: "AI & extensions", items: ["LLM integration (Groq)", "MCP servers", "Manifest V3 extensions"] },
      { h: "Practices", items: ["Performance optimisation", "Responsive design", "Component architecture", "State management", "RBAC", "PWA", "SaaS"] },
    ],
  },
  experience: {
    eyebrow: "05 — Experience",
    title: "Where I've <em>worked.</em>",
    blurb: "Internal tools, AI products and a few maps along the way.",
    items: [
      { when: "Jul 2023 — Present", role: "UI Developer", at: "Media.net", loc: "Mumbai", d: "Building scalable React.js and Next.js apps with TypeScript, integrating REST APIs for data-heavy internal tools. Shipped AI-powered features for Ultra AI Chat and lifted analytics platform performance by 20%.", cur: true },
      { when: "May 2022 — Jul 2023", role: "Junior Web Developer", at: "TechnoPurple Tracking", loc: "Mumbai", d: "Dashboards and internal tools in JavaScript. Vehicle tracking with Google Maps API and OpenLayers, plus analytics features and UI performance work.", cur: false },
    ],
  },
  education: {
    eyebrow: "06 — Education",
    title: "Learning & <em>credentials.</em>",
    items: [
      { kind: "Degree", t: "B.Sc Computer Science", at: "SK Somaiya Degree College of Arts, Science and Commerce", loc: "Mumbai", when: "2019 — 2022" },
      { kind: "Certification", t: "Software Engineering Virtual Experience", at: "J.P. Morgan", loc: "Virtual programme", when: "June 2024" },
    ],
  },
  contact: {
    eyebrow: "07 — Contact",
    pre: "Let's build",
    post: "something.",
    mail: "modisunny25@gmail.com",
    cols: [
      { h: "Profiles", links: [["GitHub", "https://github.com/sunnymodi291"], ["LinkedIn", "https://linkedin.com/in/sunny-modi"]] },
      { h: "Projects", links: [["Pocketways", "https://pocketways.vercel.app/"], ["TrackEzz", "https://trackezz-webapp.vercel.app/"]] },
      { h: "Reach me", links: [["Email", "mailto:modisunny25@gmail.com"]] },
    ],
  },
};

export type Data = typeof DEFAULTS;
export type Project = Data["work"]["items"][number];

export const SECTION_META = [
  { id: "hero", label: "Hero", nav: "" },
  { id: "marquee", label: "Skills ticker", nav: "" },
  { id: "about", label: "About", nav: "About" },
  { id: "work", label: "Projects", nav: "Projects" },
  { id: "services", label: "Services", nav: "Services" },
  { id: "stack", label: "Skills", nav: "Skills" },
  { id: "experience", label: "Experience", nav: "Experience" },
  { id: "education", label: "Education", nav: "Education" },
  { id: "contact", label: "Contact", nav: "Contact" },
] as const;

export const ACCENTS = ["#d4ff3a", "#ff5a36", "#7ad7ff", "#ffb020", "#ff7ab8", "#9bff9b"];

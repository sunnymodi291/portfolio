/* Human-readable names for content fields (shared by the editor and the history log). */
export const LABELS: Record<string, string> = {
  t: "Title", d: "Description", n: "Value", s: "Suffix", l: "Label", h: "Heading", at: "Company / institution", loc: "Location",
  kind: "Type", when: "When", mail: "Email address", pre: "Heading — first part", post: "Heading — accent part", big: "Lead statement",
  paras: "Paragraphs", facts: "At a glance", stats: "Stat cards", metrics: "Highlights", links: "Links", tags: "Tags",
  leadPre: "Intro — before rotating word", leadPost: "Intro — after rotating word", words: "Rotating words", cta1: "Primary button", cta2: "Secondary button",
  first: "First name", last: "Last name", years: "Years badge", eyebrow: "Eyebrow label", blurb: "Intro text", cols: "Link columns",
  art: "Artwork (when no image)", core: "Core skills", groups: "Skill groups", items: "Items", showLogo: "Show logo in header", logo: "Logo text", year: "Year", footer: "Footer text",
  cur: "Current role", image: "Screenshot", summary: "Summary", stack: "Tech stack", role: "Role", title: "Title",
};
export const label = (k: string) => LABELS[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

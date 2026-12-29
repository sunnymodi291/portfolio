"use client";
import { useEffect, useRef, useState } from "react";
import Ed from "./Ed";
import { useStore, useUI } from "@/lib/store";
import { art } from "@/lib/art";

export const Arrow = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="M3 11 11 3M4.5 3H11v6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ICON_PATHS: Record<string, string> = {
  GitHub: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  LinkedIn: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
};
function SocialLink({ label, href }: { label: string; href: string }) {
  const path = ICON_PATHS[label];
  return (
    <a className="ico" href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener" aria-label={label} title={label}>
      {path ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={path} /></svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
      )}
    </a>
  );
}

const FAVICONS: Record<string, string> = {
  Pocketways: "/projects/fav-pocketways.png",
  TrackEzz: "/projects/fav-trackezz.ico",
};
function LinkIcon({ label }: { label: string }) {
  const path = ICON_PATHS[label];
  if (FAVICONS[label]) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="lnk__fav" src={FAVICONS[label]} alt="" width={18} height={18} loading="lazy" />;
  }
  return path ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={path} /></svg>
  ) : label === "Email" ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" /></svg>
  );
}

function Head({ sec }: { sec: "about" | "work" | "services" | "stack" | "education" }) {
  return (
    <div className="sec__head">
      <div>
        <Ed as="div" path={`${sec}.eyebrow`} className="eyebrow" />
        <Ed as="h2" html path={`${sec}.title`} className="sec__title" />
      </div>
    </div>
  );
}

/* ---------- Hero ---------- */
function Letters({ word, serif, start }: { word: string; serif?: boolean; start: number }) {
  return (
    <span className="row">
      {[...word].map((c, i) => (
        <span key={i} className={`ch ${serif ? "serif" : ""}`} style={{ ["--i" as string]: start + i }}>{c}</span>
      ))}
    </span>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  // cursor position -> CSS variables (spotlight dots + parallax chips); no React re-render
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--hx", `${e.clientX - r.left}px`);
    el.style.setProperty("--hy", `${e.clientY - r.top}px`);
    el.style.setProperty("--px", String(((e.clientX - r.left) / r.width - 0.5) * 2));
    el.style.setProperty("--py", String(((e.clientY - r.top) / r.height - 0.5) * 2));
  };
  const onLeave = () => {
    const el = ref.current; if (!el) return;
    el.style.setProperty("--px", "0"); el.style.setProperty("--py", "0");
    el.style.setProperty("--hx", "-400px"); el.style.setProperty("--hy", "-400px");
  };
  const h = useStore((s) => s.data.hero);
  const cols = useStore((s) => s.data.contact.cols);
  const mail = useStore((s) => s.data.contact.mail);
  const links = cols[0]?.links ?? [];
  const [wi, setWi] = useState(0);
  const [out, setOut] = useState(false);
  useEffect(() => {
    if (h.words.length < 2) return;
    let swap: ReturnType<typeof setTimeout>;
    const t = setInterval(() => {
      setOut(true);
      swap = setTimeout(() => { setWi((i) => (i + 1) % h.words.length); setOut(false); }, 350);
    }, 2600);
    return () => { clearInterval(t); clearTimeout(swap); };
  }, [h.words.length]);
  return (
    <section className="sec hero" id="hero" ref={ref} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="hero__grid">
        <div className="hero__main">
          <Ed as="p" path="hero.greeting" className="hero__hi" />
          <h1 className="hero__name" aria-label={`${h.first} ${h.last}`}>
            <span className="row" aria-hidden="true"><Letters word={h.first} start={0} /></span>
            <span className="row" aria-hidden="true"><Letters word={h.last} serif start={h.first.length} /></span>
          </h1>
          <p className="hero__role"><Ed path="hero.role" /><span> · </span><Ed path="hero.location" /></p>
          <p className="hero__lead">
            <Ed path="hero.leadPre" /> <span className={`swap ${out ? "out" : ""}`}>{h.words[wi % h.words.length]}</span> <Ed path="hero.leadPost" />
          </p>
          <div className="btns hero__cta">
            <a className="btn" href="#work"><Ed path="hero.cta1" /><Arrow /></a>
            <a className="btn btn--ghost" href="#contact"><Ed path="hero.cta2" /></a>
          </div>
          <div className="hero__links">
            {links.map(([label, href]) => (<SocialLink key={label} label={label} href={href} />))}
            <SocialLink label="Email" href={`mailto:${mail}`} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Marquee ---------- */
export function Marquee() {
  const items = useStore((s) => s.data.marquee.items);
  const track = useRef<HTMLDivElement>(null);
  // the ticker speeds up with scroll velocity, then eases back to its cruising speed
  useEffect(() => {
    const anim = track.current?.getAnimations()[0];
    if (!anim || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = scrollY, target = 1, rate = 1, raf = 0;
    const tick = () => {
      target += (1 - target) * 0.04;
      rate += (target - rate) * 0.06;
      anim.playbackRate = rate;
      raf = rate > 1.02 || target > 1.02 ? requestAnimationFrame(tick) : 0;
      if (!raf) anim.playbackRate = 1;
    };
    const onScroll = () => {
      target = Math.min(1 + Math.abs(scrollY - last) * 0.05, 1.8);
      last = scrollY;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);
  const one = items.map((t, i) => (<span key={i} className="mq-i">{t}<i /></span>));
  return (
    <div className="marquee" id="marquee" aria-hidden="true">
      <div className="marquee__track" ref={track}>
        <div className="marquee__item">{one}</div>
        <div className="marquee__item">{one}</div>
      </div>
    </div>
  );
}

/* ---------- About ---------- */
function Count({ to }: { to: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(to);
  useEffect(() => {
    const target = parseFloat(to);
    if (Number.isNaN(target) || matchMedia("(prefers-reduced-motion: reduce)").matches) { setVal(to); return; }
    setVal("0");
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400);
        setVal(String(Math.round(target * (1 - Math.pow(1 - k, 4)))));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(ref.current!);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <span ref={ref}>{val}</span>;
}

export function About() {
  const a = useStore((s) => s.data.about);
  return (
    <section className="sec" id="about">
      <Head sec="about" />
      <div className="about">
        <div className="about__stats">
          {a.stats.map((s, i) => (
            <div key={i} className="stat">
              <div className="n"><Count to={s.n} /><sup><Ed path={`about.stats.${i}.s`} /></sup></div>
              <Ed as="div" path={`about.stats.${i}.l`} className="eyebrow" />
            </div>
          ))}
        </div>
        <div className="about__cols">
          <div className="about__txt">
            <Ed as="p" html path="about.big" className="about__big" />
            {a.paras.map((_, i) => (<Ed key={i} as="p" path={`about.paras.${i}`} />))}
          </div>
          <aside className="about__card">
            <div className="about__cardh">At a glance</div>
            <dl className="facts">
              {a.facts.map((_, i) => (
                <div key={i}><dt><Ed path={`about.facts.${i}.0`} /></dt><dd><Ed path={`about.facts.${i}.1`} /></dd></div>
              ))}
            </dl>
          </aside>
        </div>
      </div>
    </section>
  );
}

/* ---------- Work ---------- */
export function Work() {
  const items = useStore((s) => s.data.work.items);
  return (
    <section className="sec" id="work">
      <Head sec="work" />
      <div className="projs">
        {items.map((p, i) => {
          const links = p.links.filter(([, href]) => href && href !== "#");
          return (
            <article key={i} className="card proj">
              {p.image ? (
                links[0] ? (
                  <a className="proj__art proj__shot" href={links[0][1]} target="_blank" rel="noopener" aria-label={`Open ${p.title}`}>
                    <img src={p.image} alt={`${p.title} homepage`} loading="lazy" />
                  </a>
                ) : (
                  <div className="proj__art proj__shot"><img src={p.image} alt={`${p.title} homepage`} loading="lazy" /></div>
                )
              ) : (
                <div className="proj__art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art(p.art, p.title) }} />
              )}
              <div className="proj__body">
                <div className="proj__top">
                  <span>{String(i + 1).padStart(2, "0")} · {p.tags.join(" · ")}</span>
                  <Ed path={`work.items.${i}.year`} />
                </div>
                <Ed as="h3" path={`work.items.${i}.title`} />
                <Ed as="p" path={`work.items.${i}.summary`} className="proj__sum" />
                <div className="proj__stack"><span>Stack</span><p>{p.stack.split(",").map((t) => t.trim()).join(" · ")}</p></div>
                <ul className="proj__hl">
                  {p.metrics.map((m) => (<li key={m[1]}><b>{m[0]}</b><span>{m[1]}</span></li>))}
                </ul>
                {links.length > 0 && (
                  <div className="btns proj__links">
                    {links.map(([label, href], k) => (
                      <a key={label} className={`btn btn--sm ${k ? "btn--ghost" : ""}`} href={href} target="_blank" rel="noopener">{label}<Arrow /></a>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- Services ---------- */
const ICONS = [
  "M4 20 20 4M7 4h13v13",
  "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7",
  "m8 8-5 4 5 4M16 8l5 4-5 4M14 5l-4 14",
  "M3 12c3-8 6-8 9 0s6 8 9 0",
];
export function Services() {
  const items = useStore((s) => s.data.services.items);
  return (
    <section className="sec" id="services">
      <Head sec="services" />
      <div className="svc">
        {items.map((x, i) => (
          <article key={i} className="card">
            <div className="svc__ico">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[i % ICONS.length]} /></svg>
            </div>
            <div>
              <Ed as="h3" path={`services.items.${i}.t`} />
              <Ed as="p" path={`services.items.${i}.d`} />
              <ul>{x.tags.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------- Skills ---------- */
export function Stack() {
  const st = useStore((s) => s.data.stack);
  return (
    <section className="sec" id="stack">
      <Head sec="stack" />
      <Ed as="p" path="stack.blurb" className="stk__blurb" />
      <div className="skl">
        {st.groups.map((g, i) => (
          <div key={g.h} className="skl__row">
            <div className="skl__h"><Ed path={`stack.groups.${i}.h`} /></div>
            <ul className="skl__list">
              {g.items.map((t) => (<li key={t}>{t}</li>))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- Experience ---------- */
export function Experience() {
  const x = useStore((s) => s.data.experience);
  return (
    <section className="sec" id="experience">
      <div className="xp">
        <div className="xp__side">
          <Ed as="div" path="experience.eyebrow" className="eyebrow" />
          <Ed as="h2" html path="experience.title" className="sec__title" style={{ marginTop: 14 }} />
          <Ed as="p" path="experience.blurb"  />
        </div>
        <div className="tl">
          {x.items.map((e, i) => (
            <div key={i} className={`tl__i ${e.cur ? "cur" : ""}`}>
              <div className="tl__when"><Ed path={`experience.items.${i}.when`} /> · <Ed path={`experience.items.${i}.loc`} /></div>
              <h3><Ed path={`experience.items.${i}.role`} /> <span>@ <Ed path={`experience.items.${i}.at`} /></span></h3>
              <ul className="tl__pts">
                {e.d.split(/(?<=\.)\s+/).filter(Boolean).map((t, k) => (<li key={k}>{t}</li>))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Education ---------- */
export function Education() {
  const items = useStore((s) => s.data.education.items);
  return (
    <section className="sec" id="education">
      <Head sec="education" />
      <div className="edu">
        {items.map((e, i) => (
          <article key={i} className="card edu__i">
            <div className="edu__top"><Ed path={`education.items.${i}.kind`} className="edu__kind" /><Ed path={`education.items.${i}.when`} className="edu__when" /></div>
            <Ed as="h3" path={`education.items.${i}.t`} />
            <div className="edu__meta">
              <Ed as="div" path={`education.items.${i}.at`} className="edu__at" />
              <Ed as="div" path={`education.items.${i}.loc`} className="edu__loc" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------- Contact ---------- */
export function Contact() {
  const c = useStore((s) => s.data.contact);
  const site = useStore((s) => s.data.site);
  const name = useStore((s) => `${s.data.hero.first} ${s.data.hero.last}`);
  const editing = useStore((s) => s.theme.editing);
  const say = useUI((s) => s.say);
  const copy = async () => {
    if (editing) return;
    try { await navigator.clipboard.writeText(c.mail); say("Email copied to clipboard"); }
    catch { location.href = `mailto:${c.mail}`; }
  };
  return (
    <section className="sec contact" id="contact">
      <div className="contact__wrap">
        <div className="contact__lead">
          <Ed as="div" path="contact.eyebrow" className="eyebrow" />
          <h2 className="contact__big">
            <Ed path="contact.pre" /> <Ed path="contact.post" className="serif" />
          </h2>
          <div className="contact__actions">
            <button className="contact__mail" onClick={copy} title="Click to copy">
              <Ed path="contact.mail" /><Arrow />
            </button>
          </div>
        </div>
        <div className="contact__grid">
          {c.cols.map((col) => (
            <div key={col.h}>
              <h4>{col.h}</h4>
              {col.links.map(([label, href]) => (
                <a key={label} className="lnk" href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener"><LinkIcon label={label} /><span>{label}</span></a>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="foot">
        <span className="foot__copy">© {site.year} {name}</span>
        <nav className="foot__links" aria-label="Profiles">
          {c.cols[0].links.map(([label, href]) => (
            <a key={label} className="lnk" href={href} target="_blank" rel="noopener"><LinkIcon label={label} /><span>{label}</span></a>
          ))}
        </nav>
        <a className="foot__top" href="#hero">Back to top ↑</a>
      </div>
    </section>
  );
}

export const SECTIONS: Record<string, () => React.JSX.Element> = {
  hero: Hero, marquee: Marquee, about: About, work: Work, services: Services, stack: Stack, experience: Experience, education: Education, contact: Contact,
};

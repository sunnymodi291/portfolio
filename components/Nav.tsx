"use client";
import { useEffect, useRef, useState } from "react";
import Ed from "./Ed";
import { SECTION_META } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function Nav() {
  const order = useStore((s) => s.order);
  const hidden = useStore((s) => s.hidden);
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);
  const linksRef = useRef<HTMLElement>(null);
  const showLogo = useStore((s) => s.data.site.showLogo) !== false;
  const contact = useStore((s) => s.data.contact);
  const profiles = contact.cols[0]?.links ?? [];
  const links = order.filter((id) => !hidden[id]).map((id) => SECTION_META.find((s) => s.id === id)!).filter((s) => s.nav);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    document.querySelectorAll("main section").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [order, hidden]);

  // slide a single highlight pill under the active link
  useEffect(() => {
    const box = linksRef.current; if (!box) return;
    const place = () => {
      const a = box.querySelector<HTMLElement>("a.is-on");
      if (!a) { delete box.dataset.on; return; }
      box.style.setProperty("--x", `${a.offsetLeft}px`);
      box.style.setProperty("--w", `${a.offsetWidth}px`);
      box.dataset.on = "1";
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [active, order, hidden]);

  // lock page scroll while the mobile menu is open; close on Esc or when resizing to desktop
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onResize = () => innerWidth > 900 && setOpen(false);
    addEventListener("keydown", onKey);
    addEventListener("resize", onResize);
    return () => { removeEventListener("keydown", onKey); removeEventListener("resize", onResize); document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
    <header className={`nav ${open ? "nav--open" : ""} ${showLogo ? "" : "nav--nologo"}`} id="nav">
      {showLogo && <a href="#hero" className="nav__logo" onClick={() => setOpen(false)}><i /><Ed path="site.logo" /></a>}
      <nav className="nav__links" aria-label="Sections" ref={linksRef}>
        {links.map((s) => (
          <a key={s.id} href={`#${s.id}`} className={active === s.id ? "is-on" : ""}>{s.nav}</a>
        ))}
      </nav>
      <button className="burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mnav" onClick={() => setOpen((v) => !v)}>
        <span /><span />
      </button>
    </header>
      <div className={`mnav ${open ? "mnav--open" : ""}`} id="mnav" aria-hidden={!open} inert={!open}>
        <p className="mnav__label">Navigate</p>
        <ul>
          {links.map((s, i) => (
            <li key={s.id} style={{ ["--i" as string]: i }}>
              <a href={`#${s.id}`} className={active === s.id ? "is-on" : ""} onClick={() => setOpen(false)}>
                <span>{String(i + 1).padStart(2, "0")}</span>{s.nav}
              </a>
            </li>
          ))}
        </ul>
        <div className="mnav__foot" style={{ ["--i" as string]: links.length }}>
          <a className="btn mnav__cta" href="#contact" onClick={() => setOpen(false)}>Get in touch</a>
          <div className="mnav__meta">
            <a href={`mailto:${contact.mail}`}>{contact.mail}</a>
            <div>
              {profiles.map(([label, href]) => (
                <a key={label} href={href} target="_blank" rel="noopener">{label} ↗</a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

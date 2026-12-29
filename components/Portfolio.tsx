"use client";
import { useEffect, useState } from "react";
import { loadSite, useStore, useUI } from "@/lib/store";
import type { Site } from "@/lib/site";
import { SECTIONS } from "./sections";
import Nav from "./Nav";

export default function Portfolio({ initial }: { initial: Site }) {
  // put the server-provided content in the store before anything renders (same result on server and client)
  useState(() => { loadSite(initial); return 0; });
  const order = useStore((s) => s.order);
  const hidden = useStore((s) => s.hidden);
  const data = useStore((s) => s.data);
  const theme = useStore((s) => s.theme);
  const toast = useUI((s) => s.toast);

  // in-page links scroll to the section without ever putting "#section" in the URL
  useEffect(() => {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const id = a.getAttribute("href")!.slice(1);
      const fromMenu = !!a.closest(".mnav"); // jump instantly under the menu so closing doesn't show the page scrolling
      // wait a frame so the mobile menu can release its scroll lock first
      setTimeout(() => {
        const smooth = !fromMenu && !matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (id === "hero" || !id) scrollTo({ top: 0, behavior: smooth ? "smooth" : "instant" });
        else document.getElementById(id)?.scrollIntoView({ behavior: smooth ? "smooth" : "instant", block: "start" });
      }, 30);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // scroll reveal: below-the-fold blocks fade/slide in once as they enter the viewport
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const SEL = ".sec__head, .about__stats .stat, .about__txt, .about__card, .svc > .card, .proj, .skl__row, .xp__side, .tl__i, .edu__i, .contact__wrap, .foot";
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        io.unobserve(el);
        el.classList.add("rv-in");
        // drop the helper classes afterwards so hover transforms etc. are untouched
        setTimeout(() => el.classList.remove("rv", "rv-in"), 1200);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    const t = setTimeout(() => {
      document.querySelectorAll<HTMLElement>(SEL).forEach((el, i) => {
        if (el.classList.contains("rv") || el.getBoundingClientRect().top < innerHeight * 0.92) return;
        // stagger siblings that sit in the same row/grid
        const sibs = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.matches(SEL)) : [];
        el.style.setProperty("--rv-d", `${Math.min(sibs.indexOf(el), 4) * 80}ms`);
        el.classList.add("rv");
        io.observe(el);
        void i;
      });
    }, 120);
    return () => { clearTimeout(t); io.disconnect(); };
  }, [order, hidden]);

  // theme -> CSS variables / body classes / title
  useEffect(() => {
    document.title = data.meta.title;
  }, [data.meta.title]);

  return (
    <>
      <style>{`:root{--acc:${/^#[0-9a-f]{6}$/i.test(theme.accent) ? theme.accent : "#d4ff3a"}}`}</style>
      <div className="scrollbar" aria-hidden="true" />
      <Nav />
      <main className="relative z-[1]">
        {order.filter((id) => !hidden[id]).map((id) => {
          const Section = SECTIONS[id];
          return Section ? <Section key={id} /> : null;
        })}
      </main>
      <div className={`toast ${toast ? "on" : ""}`} role="status">{toast}</div>
    </>
  );
}

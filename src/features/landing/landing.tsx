"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  ArrowRight,
  MailOpen,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Globe2,
  Menu,
  Plus,
  X,
} from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { findTemplate, templates } from "@/features/invitations/catalog";
import { Collection, Preview, type Sample } from "./collection";

import { Guide } from "./guide";
import { Replies } from "./replies";
import { words } from "./text";
import s from "./landing.module.css";

function Brand() {
  return (
    <a className={s.brand} href="#top" aria-label="Casuum">
      <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
        <rect
          width="24"
          height="28"
          x="4"
          y="6"
          rx="5"
          transform="rotate(-18 16 20)"
          fill="#a898ff"
        />
        <rect
          width="25"
          height="29"
          x="12"
          y="6"
          rx="5"
          transform="rotate(14 24 20)"
          fill="var(--primary)"
        />
        <path d="M14 13l8.5 10q1 1 2 .5L37 18" fill="none" stroke="white" strokeWidth="2.6" />
      </svg>
      Casuum
    </a>
  );
}

function Header({ lang, change }: { lang: Locale; change: (l: Locale) => void }) {
  const [open, setOpen] = useState(false);
  const t = words[lang];
  return (
    <header
      className={s.header}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          document.getElementById("toggle-menu")?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <Brand />
      <div className={s.user}>
        <label className={s.languages}>
          <Globe2 size={17} />
          {lang}
          <ChevronDown size={14} />
          <select
            value={lang}
            aria-label={t.language}
            onChange={(e) => change(e.target.value === "so" ? "so" : "en")}
          >
            <option lang="en" value="en">
              English
            </option>
            <option lang="so" value="so">
              Af Soomaali
            </option>
          </select>
        </label>
        <Link href={`/${lang}/events`} prefetch={false} className={s.app}>
          {t.openApp} <ArrowUpRight size={18} />
        </Link>
        <button
          id="toggle-menu"
          type="button"
          className={s.menu}
          onClick={() => setOpen(!open)}
          aria-label={t.menu}
          aria-controls="navigation"
          aria-expanded={open}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <nav aria-label={t.nav} id="navigation" data-open={open} onClick={() => setOpen(false)}>
        <a href="#invitations">{t.gallery}</a>
        <a href="#how-it-works">{t.guide}</a>
        <a href="#replies">{t.replies}</a>
        <a href="#faq">{t.faq}</a>
      </nav>
    </header>
  );
}

function CreateLink({ lang }: { lang: Locale }) {
  return (
    <Link href={`/${lang}/auth/register`} className={s.action} prefetch={false}>
      {words[lang].start} <ArrowRight size={20} strokeWidth={2.2} />
    </Link>
  );
}

function Questions({ lang }: { lang: Locale }) {
  const t = words[lang];
  return (
    <section id="faq" className={s.faq}>
      <h2>
        {t.ask[0]} <em>{t.ask[1]}</em>
      </h2>
      <div>
        {t.answers.map(([question, answer], i) => (
          <details name="faq" key={i}>
            <summary>
              {question} <Plus size={23} />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Landing() {
  const [lang, setLang] = useState<Locale>("en");
  const [sample, setSample] = useState<Sample | null>(null);
  useEffect(() => {
    const openSharedDesign = () => {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const item = findTemplate(params.get("design") ?? "");
      if (item) {
        setLang(params.get("lang") === "so" ? "so" : "en");
        setSample({ template: item });
      } else {
        setSample(null);
      }
    };
    openSharedDesign();
    window.addEventListener("hashchange", openSharedDesign);
    return () => window.removeEventListener("hashchange", openSharedDesign);
  }, []);
  const t = words[lang];
  return (
    <div className={s.home} id="top" lang={lang}>
      <a className={s.skip} href="#main">
        {copy[lang].skip}
      </a>
      <Header lang={lang} change={setLang} />
      <main id="main" tabIndex={-1}>
        <section className={s.hero}>
          <h1>
            {t.title[0]}{" "}
            <em>
              {t.title[1]}
              <svg viewBox="0 0 190 18" fill="none" aria-hidden="true">
                <path
                  d="M3 14Q74 -2 186 5Q99 4 49 16"
                  stroke="currentColor"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </em>
          </h1>
          <p>{t.intro}</p>
          <div className={s.actions}>
            <CreateLink lang={lang} />
            <a
              className={s.openSample}
              role="button"
              href={`#design=${templates[0].key}&lang=${lang}`}
              aria-haspopup="dialog"
              onKeyDown={(e) => {
                if (e.key === " ") {
                  e.preventDefault();
                  e.currentTarget.click();
                }
              }}
              aria-label={t.openSample}
              onClick={(e) => {
                e.preventDefault();
                setSample({ template: templates[0] });
              }}
            >
              <MailOpen size={18} />
              {t.open}
            </a>
          </div>
        </section>
        <Collection lang={lang} onPreview={setSample} />
        <Guide lang={lang} />
        <Replies lang={lang} />
        <Questions lang={lang} />
        <section className={s.closing}>
          <h2>
            {t.closing[0]} <em>{t.closing[1]}</em>
          </h2>
          <CreateLink lang={lang} />
        </section>
      </main>
      <footer className={s.footer}>
        <Brand />
        <Link href={`/${lang}/events`} prefetch={false}>
          {t.openApp} <ArrowUpRight size={18} />
        </Link>
        <a href="#top">
          {t.top} <ArrowUp size={16} />
        </a>
      </footer>
      {sample && (
        <Preview
          key={sample.template.key}
          sample={sample}
          lang={lang}
          onDismiss={() => {
            if (new URLSearchParams(location.hash.slice(1)).has("design"))
              history.replaceState(null, "", location.pathname + location.search);
            setSample(null);
          }}
        />
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  ArrowRight,
  MailOpen,
  ArrowUpRight,
  ChevronDown,
  Globe2,
  Menu,
  Plus,
  X,
} from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { findTemplate, templates } from "@/features/invitations/originals";
import { Collection, Preview, type Sample } from "./collection";

import { BrandMark } from "./brand-mark";
import { Footer } from "./footer";
import { Guide } from "./guide";
import { HeroHeadline } from "./hero-headline";
import { Replies } from "./replies";
import { words } from "./text";
import s from "./landing.module.css";

function Brand() {
  return (
    <a className={s.brand} href="#top" aria-label="Casuum">
      <BrandMark />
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
  const [animateHeadline, setAnimateHeadline] = useState(true);
  const [sample, setSample] = useState<Sample | null>(null);
  useEffect(() => {
    const openSharedDesign = () => {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const item = findTemplate(params.get("design") ?? "");
      if (item) {
        setAnimateHeadline(false);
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
      <Header
        lang={lang}
        change={(locale) => {
          setAnimateHeadline(false);
          setLang(locale);
        }}
      />
      <main id="main" tabIndex={-1}>
        <section className={s.hero}>
          <HeroHeadline title={t.title} animate={animateHeadline} />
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
      </main>
      <Footer lang={lang}>
        <CreateLink lang={lang} />
      </Footer>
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

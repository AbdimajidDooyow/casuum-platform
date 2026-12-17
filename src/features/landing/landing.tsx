"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronDown, Globe2, Menu, Plus, X } from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { findTemplate, templates } from "@/features/invitations/catalog";
import { Collection, Preview, type Sample } from "./collection";
import { Bloom, Letter } from "./letter";
import { words } from "./text";
import s from "./landing.module.css";

function Brand() {
  return (
    <a className={s.brand} href="#top" aria-label="Casuum">
      <Bloom />
      casuum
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
        <a href="#faq">{t.faq}</a>
      </nav>
    </header>
  );
}

function Birds() {
  return (
    <svg aria-hidden="true" viewBox="0 0 1600 1000" preserveAspectRatio="none" className={s.birds}>
      {[
        [357, 480, 0.81, 11],
        [413, 436, 1.15, -9],
        [465, 481, 0.53, -6],
        [1219, 414, 0.93, -15],
        [1160, 454, 0.61, 9],
      ].map(([x, y, k, a]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`}>
          <path
            fill="currentColor"
            d="M-22 -8 Q-12 -10 0 -2 Q9 -15 24 -15 Q9 -11 1 3 Q0 6 -2 2 Q-10 -6 -22 -8"
          />
        </g>
      ))}
    </svg>
  );
}

function CreateLink({ lang }: { lang: Locale }) {
  return (
    <Link href={`/${lang}/auth/register`} className={s.action} prefetch={false}>
      {words[lang].start} <ArrowUpRight size={21} strokeWidth={2.2} />
    </Link>
  );
}

function Guide({ lang }: { lang: Locale }) {
  const t = words[lang];
  return (
    <>
      <section id="how-it-works" className={s.guide}>
        <p className={s.kicker}>{t.guide}</p>
        <h2>
          {t.stepsTitle[0]} <em>{t.stepsTitle[1]}</em>
        </h2>
        <ol role="list">
          {t.steps.map(([title, text], i) => (
            <li key={i}>
              <div className={s.postage} aria-hidden="true">
                <div>
                  <Image
                    src="/stamps.webp"
                    alt=""
                    fill
                    unoptimized
                    loading="lazy"
                    fetchPriority="low"
                  />
                  <span>0{i + 1}</span>
                  <b>CASUUM</b>
                </div>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>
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
    </>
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
          <picture className={s.scene}>
            <source media="(max-width: 700px)" srcSet="/shore-mobile.webp" />
            <Image src="/shore.webp" alt="" fill unoptimized loading="eager" fetchPriority="high" />
          </picture>
          <Birds />
          <div className={s.greeting}>
            <h1>
              {t.title[0]} <em>{t.title[1]}</em>
            </h1>
            <p>{t.intro}</p>
            <CreateLink lang={lang} />
          </div>
          <div className={s.post}>
            <Letter
              hint={t.open}
              label={t.openSample}
              onOpen={() => setSample({ template: templates[0], fromHero: true })}
              opening={!!sample?.fromHero}
            />
          </div>
          <a href="#invitations" className={s.down} aria-label={t.gallery}>
            <ArrowDown />
          </a>
        </section>
        <Collection lang={lang} onPreview={setSample} />
        <Guide lang={lang} />
        <section className={s.closing}>
          <picture className={s.scene}>
            <source media="(max-width: 700px)" srcSet="/night.webp" />
            <Image src="/evening.webp" alt="" fill unoptimized loading="lazy" fetchPriority="low" />
          </picture>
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

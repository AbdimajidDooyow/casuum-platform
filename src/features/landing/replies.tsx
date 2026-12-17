import { useState } from "react";
import { ArrowDown, Check, Clock3, X, Users } from "lucide-react";
import { eventDate, type Locale } from "@/i18n/locale";
import { words } from "./text";
import s from "./replies.module.css";

type Reply = "attending" | "waiting" | "declined";
type Filter = "all" | Reply;
const filters: Filter[] = ["all", "attending", "waiting", "declined"];
const statuses = { attending: Check, waiting: Clock3, declined: X };
const examples: { name: string; reply: Reply }[] = [
  { name: "Sagal Ali", reply: "attending" },
  { name: "Yusuf Omar", reply: "waiting" },
  { name: "Maryan Noor", reply: "attending" },
  { name: "Hassan Abdi", reply: "declined" },
];

export function Replies({ lang }: { lang: Locale }) {
  const t = words[lang];
  const [reply, setReply] = useState<Reply>("waiting");
  const [filter, setFilter] = useState<Filter>("all");
  const list = [{ name: t.defaultName, reply }, ...examples];
  const shown = list.filter((item) => filter === "all" || item.reply === filter);
  function respond(choice: Reply) {
    setReply(choice);
    setFilter("all");
  }
  return (
    <>
      <section className={s.guest} id="replies" aria-labelledby="guest-heading">
        <div className={s.inner}>
          <div className={s.copy}>
            <span>{t.guests}</span>
            <h2 id="guest-heading">
              {t.linkTitle[0]} <em>{t.linkTitle[1]}</em>
            </h2>
            <p>{t.linkBody}</p>
            <a href="#guest-list">
              {t.seeList}
              <ArrowDown size={18} />
            </a>
          </div>
          <div className={s.letter}>
            <div className={s.paper}>
              <div className={s.print}>
                <svg
                  viewBox="0 0 360 65"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M-40 35Q49 40 95 35T176 35M184 35 Q252 32 300 37T400 35M-40 39Q48 44 95 39T176 39M184 39Q252 36 300 41T400 39" />
                  <path d="M176 34C160 6 120 0 128 23Q133 35 176 36C147 32 129 25 138 18Q151 10 176 34M184 34C200 6 240 0 232 23Q227 35 184 36C213 32 231 25 222 18Q209 10 184 34M175 33Q180 28 185 33L184 41Q179 45 176 41Z" />
                  <path d="M177 40C155 57 120 30 101 60Q116 50 125 52Q161 56 177 40M183 40C205 57 240 30 259 60Q244 50 235 52Q199 56 183 40" />
                </svg>
                <span>{t.sample}</span>
                <strong>Hodan &amp; Ali</strong>
                <time dateTime="2027-07-16T14:00:00Z">
                  {eventDate("2027-07-16T14:00:00Z", lang, "Africa/Mogadishu", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}{" "}
                  · Muqdisho
                </time>
              </div>
              <div className={s.answer}>
                <p aria-live="polite">
                  {reply === "waiting"
                    ? t.defaultName + ", " + t.question
                    : reply === "attending"
                      ? t.welcome
                      : t.regrets}
                </p>
                <div role="group" aria-label={t.tryReply}>
                  <button
                    type="button"
                    aria-pressed={reply === "attending"}
                    onClick={() => respond("attending")}
                  >
                    <Check size={17} />
                    {t.yes}
                  </button>
                  <button
                    type="button"
                    aria-pressed={reply === "declined"}
                    onClick={() => respond("declined")}
                  >
                    <X size={17} />
                    {t.no}
                  </button>
                </div>
                {reply !== "waiting" && (
                  <a href="#guest-list">
                    {t.viewReply}
                    <ArrowDown size={16} />
                  </a>
                )}
                <small>{t.test}</small>
              </div>
            </div>
            <span className={s.note} aria-hidden="true">
              {t.tryReply}
              <svg
                viewBox="0 0 64 54"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M59 3C56 32 35 49 5 43m13-10L4 43l13 8" />
              </svg>
            </span>
          </div>
        </div>
      </section>
      <section className={s.host} id="guest-list" aria-labelledby="host-heading">
        <div className={s.inner}>
          <div className={s.copy}>
            <span>{t.hosts}</span>
            <h2 id="host-heading">
              {t.listTitle[0]} <em>{t.listTitle[1]}</em>
            </h2>
            <p>{t.listBody}</p>
          </div>
          <div className={s.book}>
            <h3>
              <Users size={21} />
              {t.listCaption}
            </h3>
            <div role="group" aria-label={t.filters} className={s.filters}>
              {filters.map((key) => (
                <button
                  key={key}
                  aria-pressed={filter === key}
                  type="button"
                  onClick={() => setFilter(key)}
                >
                  {t[key]}{" "}
                  <span>
                    {key === "all" ? list.length : list.filter((item) => item.reply === key).length}
                  </span>
                </button>
              ))}
            </div>
            <ul aria-live="polite" aria-atomic="true">
              {shown.map(({ name, reply }) => {
                const Icon = statuses[reply];
                return (
                  <li key={name}>
                    <span aria-hidden="true">{name[0]}</span>
                    {name}
                    <strong data-reply={reply}>
                      <Icon size={16} />
                      {t[reply]}
                    </strong>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}

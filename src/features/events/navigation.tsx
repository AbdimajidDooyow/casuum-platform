import { Disclosure } from "@/components/disclosure";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronDown,
  ContactRound,
  History,
  Mail,
  Package,
  ScanLine,
  SlidersHorizontal,
  Table2,
  UsersRound,
} from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
type Props = { lang: Locale; role: string; event: { id: string; title: string; seating: boolean } };
export function EventTools({ event, role, lang, omit }: Props & { omit?: string }) {
  const t = copy[lang],
    so = lang === "so",
    owner = role === "owner",
    manager = owner || role === "co_organizer";
  const links = [
    { path: "design", title: t.design, icon: Mail, show: manager },
    { path: "guests", title: t.guests, icon: ContactRound, show: manager || role === "inviter" },
    { path: "team", title: t.team, icon: UsersRound, show: manager || role === "inviter" },
    {
      path: "seating",
      title: so ? "Fadhiga" : "Seating",
      icon: Table2,
      show: manager && event.seating,
    },
    { path: "entry", title: t.entry, icon: ScanLine, show: manager || role === "gate" },
    {
      path: "report",
      title: so ? "Warbixinta" : "Event report",
      icon: ChartNoAxesColumn,
      show: manager,
    },
    { path: "activity", title: so ? "Wararka" : "Event activity", icon: History, show: manager },
    { path: "edit", title: t.details, icon: SlidersHorizontal, show: owner },
    { path: "billing", title: so ? "Xirmada" : "Event package", icon: Package, show: owner },
  ].filter((link) => link.show && link.path !== omit);
  if (!links.length) return null;
  return (
    <nav className={s.chapters} aria-label={so ? "Qalabka munaasabadda" : "Event tools"}>
      {links.map(({ path, title, icon: Icon }) => (
        <Link key={path} href={`/${lang}/events/${event.id}/${path}`}>
          <Icon aria-hidden size={20} />
          <span>{title}</span>
          <ArrowUpRight aria-hidden size={17} />
        </Link>
      ))}
    </nav>
  );
}

export function EventNav(props: Props & { current: string }) {
  const { event, lang, role, current } = props;
  return (
    <div className={s.eventNav}>
      <Link className={s.quiet} href={`/${lang}/events/${event.id}`}>
        <ArrowLeft size={17} aria-hidden />
        <span>{event.title}</span>
      </Link>
      {role !== "gate" && (
        <Disclosure>
          <summary>
            {lang === "so" ? "Qalabka" : "Event tools"} <ChevronDown size={16} aria-hidden />
          </summary>
          <EventTools {...props} omit={current} />
        </Disclosure>
      )}
    </div>
  );
}

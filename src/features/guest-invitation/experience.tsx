import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { MailOpen, Music2 } from "lucide-react";
import { BrandMark } from "@/features/landing/brand-mark";
import type { Board } from "@/features/invitations/document";
import { contrast } from "@/features/invitations/geometry";
import type { Locale } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
import g from "./guest.module.css";

export function Envelope({
  so,
  guest,
  board,
  open,
}: {
  so: boolean;
  guest: string;
  board?: Board;
  open: () => void;
}) {
  const seal = board?.seal ?? "#fff4de";
  return (
    <div
      className={g.envelope}
      style={
        {
          "--wrap": board?.envelope,
          "--wax": seal,
          "--stamp": contrast(seal, "#ffffff") > 4.5 ? "white" : "black",
        } as CSSProperties
      }
    >
      <div className={g.letter}>
        <BrandMark />
        <p>{so ? "Casuumaad kuu gaar ah" : "An invitation for"}</p>
        <h1 className={s.heading}>{guest}</h1>
        {board && <span className={g.seal}>{board.monogram ?? "C"}</span>}
      </div>
      <button className={s.primary} onClick={open}>
        <MailOpen aria-hidden />
        {so ? "Fur casuumaadda" : "Open invitation"}
      </button>
    </div>
  );
}

function Countdown({ when, lang }: { when: string; lang: Locale }) {
  const [now, set] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const secs = Math.floor((Date.parse(when) - now) / 1000);
  if (secs <= 0) return null;
  const digits = new Intl.NumberFormat(lang, { minimumIntegerDigits: 2 });
  return (
    <p className={g.timer}>
      {lang === "so" ? "Waxaa ka haray" : "Starts in"} ·{" "}
      {[
        Math.floor(secs / 86400),
        Math.floor(secs / 3600) % 24,
        Math.floor(secs / 60) % 60,
        secs % 60,
      ]
        .map(
          (n, i) =>
            digits.format(n) + (lang === "so" ? ["m", "s", "d", "il"] : ["d", "h", "m", "s"])[i],
        )
        .join(" ")}
    </p>
  );
}

// Two short original pieces. Start only on explicit guest action and stop when unmounted.
function Music({ so, tune }: { so: boolean; tune: string }) {
  const audio = useRef<AudioContext | null>(null);
  const [playing, set] = useState(false);
  const [failed, fail] = useState(false);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  function toggle() {
    if (playing) {
      void audio.current?.suspend();
      set(false);
      return;
    }
    try {
      if (!audio.current) {
        const ctx = new AudioContext();
        audio.current = ctx;
        const melody =
          tune === "tide"
            ? [50, 57, 64, 66, 69, 64, 57, 62, 47, 54, 62, 66, 69, 66, 59, 54]
            : [53, 60, 65, 69, 72, 69, 65, 64, 57, 64, 69, 72, 76, 72, 69, 60];
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 12, ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        melody.forEach((note, i) => {
          const pitch = 440 * 2 ** ((note - 69) / 12);
          for (let j = 0; j < ctx.sampleRate * 3; j++) {
            const t = j / ctx.sampleRate,
              index = (Math.floor(i * ctx.sampleRate * 0.75) + j) % samples.length;
            samples[index] +=
              0.065 * Math.sin(2 * Math.PI * pitch * t) * Math.min(1, t * 8) * Math.exp(-2.6 * t);
          }
        });
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(ctx.destination);
        source.start();
      }
      void audio.current.resume().catch(() => fail(true));
      set(true);
    } catch {
      fail(true);
    }
  }
  return failed ? (
    <p>{so ? "Muusig ma jiro" : "Music unavailable"}</p>
  ) : (
    <button className={s.quiet} onClick={toggle}>
      <Music2 size={18} />
      {playing ? (so ? "Jooji muusigga" : "Pause music") : so ? "Daar muusigga" : "Play music"}
    </button>
  );
}
export function Extras({
  board,
  when,
  lang,
  images,
}: {
  board?: Board;
  when: string;
  lang: Locale;
  images: string[];
}) {
  const [index, choose] = useState(0);
  const so = lang === "so";
  return (
    <>
      {board?.countdown && <Countdown lang={lang} when={when} />}
      {board?.music && board.music !== "off" && <Music so={so} tune={board.music} />}
      {!!images.length && (
        <section className={g.album} aria-label={so ? "Sawirrada" : "Gallery"}>
          <Image
            unoptimized
            width={520}
            height={360}
            src={images[index] ?? images[0]}
            alt={(so ? "Sawir " : "Photo ") + (index + 1)}
          />
          {images.length > 1 && (
            <div>
              {images.map((url, i) => (
                <button key={url} aria-pressed={i === index} onClick={() => choose(i)}>
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}

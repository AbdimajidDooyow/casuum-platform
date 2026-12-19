"use client";
import Image from "next/image";
import { useId, useEffect, useState, memo } from "react";
import { eventDate, copy } from "@/i18n/locale";
import { galleryCopy } from "@/i18n/gallery";
import type { InvitationEvent } from "./invitation";
import type { Template, Design } from "./catalog";
import { type Layer, W, H } from "./document";
import { Art } from "./art";
import { fit, face } from "./fit";
import css from "./print.module.css";

export function content(l: Layer, event: InvitationEvent, d: Design, t: Template, guest?: string) {
  switch (l.field) {
    case "title":
      return d.headline || event.title;
    case "guest":
      return guest ?? (event.locale === "so" ? "Martida" : "Guest");
    case "message":
      return d.message || "";
    case "venue":
      return d.showVenue === false ? "" : event.venue;
    case "occasion":
      if (t.family && t.occasion === "other") return galleryCopy[event.locale].generic;
      return copy[event.locale].kinds[d.board?.occasion ?? t.occasion];
    case "date":
      return eventDate(event.starts_at, event.locale, event.timezone, {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    case "time":
      return eventDate(event.starts_at, event.locale, event.timezone, {
        hour: "numeric",
        minute: "2-digit",
      });
    default:
      return l.text || "";
  }
}

function Gradient({
  id,
  from,
  to,
  angle = 90,
}: {
  id: string;
  from: string;
  to?: string;
  angle?: number;
}) {
  return to ? (
    <linearGradient id={id} gradientTransform={`rotate(${angle} .5 .5)`}>
      <stop stopColor={from} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  ) : null;
}
function Mask({ l }: { l: Layer }) {
  const { w, h } = l;
  switch (l.mask) {
    case "oval":
      return <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} />;
    case "arch":
      return <path d={`M0 ${h}V${h / 2}A${w / 2} ${h / 2} 0 0 1 ${w} ${h / 2}V${h}Z`} />;
    case "heart":
      return (
        <path
          transform={`scale(${w / 100} ${h / 100})`}
          d="M50 95C42 84 -15 38 8 13Q30-6 50 23Q72-6 92 13C116 38 58 84 50 95Z"
        />
      );
    default:
      return <rect width={w} height={h} rx={l.mask === "round" ? Math.min(w, h) * 0.15 : 0} />;
  }
}
function Portrait({ l, photo, id }: { l: Layer; photo?: string; id: string }) {
  const { w, h } = l,
    size = Math.min(w, h) * 0.66,
    z = l.zoom ?? 1,
    x = (w - w * z) * (l.cropX ?? 0.5),
    y = (h - h * z) * (l.cropY ?? 0.5);
  return (
    <>
      <clipPath id={id}>
        <Mask l={l} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        {photo ? (
          <foreignObject x={x} y={y} width={w * z} height={h * z}>
            <Image
              unoptimized
              alt=""
              width={Math.round(w * z)}
              height={Math.round(h * z)}
              src={photo}
              style={{
                width: "100%",
                height: "100%",
                maxWidth: "none",
                objectFit: "cover",
                objectPosition: `${(l.cropX ?? 0.5) * 100}% ${(l.cropY ?? 0.5) * 100}%`,
              }}
            />
          </foreignObject>
        ) : l.art ? (
          <g color="#fff3db">
            <rect width={w} height={h} fill={l.color} />
            <g transform={`translate(${(w - size) / 2} ${h * 0.54 - size / 2})`}>
              <Art name={l.art} w={size} h={size} fill="#fff3db" />
            </g>
          </g>
        ) : (
          <>
            <rect width={w} height={h} fill="#b2dcdf" />
            <g transform={`translate(${w * 0.31} ${h * 0.25})`}>
              <Art name="dhow" w={w * 0.38} h={h * 0.58} fill="#224e4b" />
            </g>
            <g transform={`translate(0 ${h * 0.73})`}>
              <Art name="wave" w={w} h={h * 0.32} fill="#408688" />
            </g>
          </>
        )}
      </g>
    </>
  );
}

// Text fitting changes only the font. Reuse the measuring surface across proofs.
let measure: CanvasRenderingContext2D | null | undefined;
function measuringContext() {
  if (measure === undefined) measure = document.createElement("canvas").getContext("2d");
  return measure;
}
const Impression = memo(function Impression({
  l,
  text,
  photo,
  ready,
  animate,
}: {
  l: Layer;
  text: string;
  photo?: string;
  ready: boolean;
  animate: boolean;
}) {
  const id = "p" + useId().replace(/[^\w-]/g, ""),
    { w, h } = l;
  const result = l.kind === "text" && text ? fit(l, text, ready ? measuringContext() : null) : null;
  const fill = l.gradient ? `url(#${id}g)` : l.color;
  return (
    <g
      data-layer={l.id}
      transform={`translate(${l.x} ${l.y}) rotate(${l.rotation ?? 0} ${w / 2} ${h / 2})`}
      opacity={l.opacity ?? 1}
      color={l.color}
    >
      <defs>
        <Gradient id={id + "g"} from={l.color} to={l.gradient} angle={l.angle} />
        {l.shadow && (
          <filter id={id + "s"} x="-60%" y="-60%" width="220%" height="220%">
            <feDropShadow
              dx="0"
              dy={l.offset ?? 5}
              stdDeviation={l.blur ?? 6}
              floodColor={l.shadow}
              floodOpacity=".55"
            />
          </filter>
        )}
      </defs>
      <g
        filter={l.shadow ? `url(#${id}s)` : undefined}
        data-motion={animate ? l.motion : undefined}
      >
        {l.kind === "art" && <Art name={l.art ?? "box"} w={w} h={h} fill={fill} />}
        {l.kind === "photo" && <Portrait l={l} id={id + "m"} photo={photo} />}
        {result && (
          <text
            aria-label={text}
            fontFamily={face(l)}
            fontSize={result.size}
            fontWeight={l.weight ?? 500}
            fontStyle={l.italic ? "italic" : "normal"}
            textDecoration={l.underline ? "underline" : "none"}
            letterSpacing={l.tracking ?? 0}
            textAnchor={l.align ?? "middle"}
            fill={fill}
          >
            {result.lines.map((line, i) => (
              <tspan
                key={i}
                x={l.align === "start" ? 0 : l.align === "end" ? w : w / 2}
                y={h / 2 + (i - (result.lines.length - 1) / 2) * result.step + result.size * 0.32}
              >
                {line}
              </tspan>
            ))}
          </text>
        )}
        {l.border && (
          <g fill="none" stroke={l.border} strokeWidth={l.stroke ?? 3}>
            <Mask l={l} />
          </g>
        )}
      </g>
    </g>
  );
});

export function Print({
  template,
  design,
  event,
  photo,
  guest,
  animate = false,
  photos,
}: {
  template: Template;
  design: Design;
  event: InvitationEvent;
  photo?: string;
  guest?: string;
  animate?: boolean;
  photos?: string[];
}) {
  const b = design.board!,
    id = "b" + useId().replace(/[^\w-]/g, "");
  const [loaded, setLoaded] = useState<string>();
  const fonts = Array.from(
    new Set(
      b.layers
        .filter((l) => l.kind === "text")
        .map((l) => (l.italic ? "italic " : "") + "500 32px " + face(l)),
    ),
  )
    .sort()
    .join(",");
  const ready = loaded === fonts;
  useEffect(() => {
    let active = true;
    Promise.all(
      fonts
        .split(",")
        .filter(Boolean)
        .map((font) => document.fonts.load(font)),
    )
      .then(() => {
        if (active) setLoaded(fonts);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fonts]);
  return (
    <svg
      className={css.print}
      data-print=""
      data-ready={ready}
      viewBox={`0 0 ${W} ${H}`}
      xmlns="http://www.w3.org/2000/svg"
      lang={event.locale}
    >
      <defs>
        <Gradient id={id} from={b.paper} to={b.gradient} angle={b.angle} />
      </defs>
      <rect width={W} height={H} fill={b.gradient ? `url(#${id})` : b.paper} />
      {b.layers.map((l) => (
        <Impression
          key={l.id}
          l={l}
          text={content(l, event, design, template, guest)}
          photo={l.kind !== "photo" ? undefined : l.slot === undefined ? photo : photos?.[l.slot]}
          animate={animate}
          ready={ready}
        />
      ))}
    </svg>
  );
}

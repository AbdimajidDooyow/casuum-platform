import { Fragment, type CSSProperties } from "react";
import s from "./landing.module.css";

function Words({ text, offset = 0 }: { text: string; offset?: number }) {
  return text.split(" ").map((word, index) => (
    <Fragment key={index}>
      {index > 0 && " "}
      <span className={s.heroWord}>
        <span data-hero-word style={{ "--word-index": offset + index } as CSSProperties}>
          {word}
        </span>
      </span>
    </Fragment>
  ));
}

export function HeroHeadline({ title, animate }: { title: readonly string[]; animate: boolean }) {
  const firstLine = title[0].split(" ").length;
  const wordCount = firstLine + title[1].split(" ").length;
  return (
    <h1
      data-reveal={animate ? "initial" : undefined}
      style={{ "--word-count": wordCount } as CSSProperties}
    >
      <Words text={title[0]} />{" "}
      <em>
        <Words text={title[1]} offset={firstLine} />
        <svg viewBox="0 0 190 18" fill="none" aria-hidden="true">
          <path
            d="M3 14Q74 -2 186 5Q99 4 49 16"
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength="1"
            strokeDasharray="1 1"
          />
        </svg>
      </em>
    </h1>
  );
}

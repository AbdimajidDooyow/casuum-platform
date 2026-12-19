import type { ReactNode } from "react";
import type { Asset } from "./document";
import { Engraving } from "./engraving";

const repeat = (count: number, draw: (i: number) => ReactNode) =>
  Array.from({ length: count }, (_, i) => <g key={i}>{draw(i)}</g>);
function Flower({ iris }: { iris: boolean }) {
  return (
    <>
      {repeat(iris ? 6 : 5, (i) => (
        <g transform={`rotate(${i * (iris ? 60 : 72)} 50 50) scale(1 ${1 - (i % 3) * 0.018})`}>
          <path
            opacity={0.82 + i * 0.03}
            d={
              iris
                ? "M50 53Q28 43 35 17L41 3 49 7 56 1Q78 19 50 53Z"
                : "M50 54C22 48 13 22 26 17Q23 6 39 9Q46 1 54 6C67 2 78 12 74 20Q85 34 50 54Z"
            }
          />
          <g stroke="#fff7da" strokeWidth=".65" opacity=".62" fill="none">
            {repeat(7, (j) => (
              <path
                d={`M50 49Q${39 + j * 4} 32 ${(iris ? 40 : 30) + j * (iris ? 3 : 6)} ${12 + (j % 3) * 4}`}
              />
            ))}
          </g>
        </g>
      ))}
      <circle cx="50" cy="50" r="10" fill="#39211e" />
      {repeat(22, (i) => (
        <g transform={`rotate(${i * 16.36} 50 50)`}>
          <path d="M50 50l-2 -13" stroke="#261823" />
          <circle cx="48" cy={36 + (i % 3)} r="1.4" fill="#f5ce74" />
        </g>
      ))}
      <circle cx="50" cy="50" r="6" fill="#b7b356" />
    </>
  );
}
function Sprig({ palm }: { palm: boolean }) {
  return (
    <>
      <path d="M9 99Q25 38 92 6" stroke="currentColor" strokeWidth="1.4" fill="none" />
      {repeat(palm ? 15 : 6, (i) => {
        const t = (i + 1) / (palm ? 17 : 7),
          x = 9 + 32 * t + 51 * t * t,
          y = 99 - 122 * t + 29 * t * t;
        return (
          <g transform={`translate(${x} ${y}) rotate(${i % 2 ? 86 : -19}) scale(${1 - t * 0.48})`}>
            <path d={palm ? "M0 0Q-8-22 13-53Q5-37 4-12Z" : "M0 0C-17-13 -1-33 7-38Q13-7 0 0Z"} />
            <path d="M0 0Q-1-13 5-31" stroke="#f7e8c5" strokeWidth=".65" fill="none" />
            {!palm && i % 2 === 0 && <ellipse cx="9" cy="1" rx="5" ry="7" fill="#302232" />}
          </g>
        );
      })}
    </>
  );
}
function Drawing({ name }: { name: Asset }) {
  switch (name) {
    case "poppy":
    case "iris":
      return <Flower iris={name === "iris"} />;
    case "olive":
    case "palm":
      return <Sprig palm={name === "palm"} />;
    case "bow":
      return (
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          {repeat(2, (i) => (
            <g transform={i ? "translate(100 0) scale(-1 1)" : ""}>
              <path strokeWidth="5" d="M50 41C31 1 -6 7 10 34Q23 54 50 41C25 56 48 75 13 93" />
              <path strokeWidth="2" d="M50 42Q19 13 12 32M46 44C20 55 37 83 8 83" />
            </g>
          ))}
          <ellipse cx="50" cy="40" rx="8" ry="6" strokeWidth="4" />
        </g>
      );
    case "filigree":
      return (
        <g stroke="currentColor" fill="none">
          {repeat(2, (i) => (
            <g transform={i ? "translate(100 0) scale(-1 1)" : ""}>
              <path d="M49 71C26 76 -2 31 14 25S18 53 9 42C-2 20 23 0 31 26S15 49 24 58Q33 68 44 52" />
              <path
                d="M49 84Q42 52 28 63Q44 56 49 84M48 54Q47 18 36 36Q32 49 48 54Z"
                fill="currentColor"
              />
            </g>
          ))}
          <path d="M50 11L55 25 50 40 45 25Z" fill="currentColor" />
        </g>
      );
    case "moon":
      return (
        <>
          <path d="M69 5A46 46 0 1 0 96 58A40 40 0 0 1 69 5Z" />
          <g transform="translate(57 20) scale(.28)">
            <Drawing name="star" />
          </g>
        </>
      );
    case "dhow":
      return (
        <g>
          <path d="M6 70Q59 80 97 63L83 82H23ZM40 2L45 68 6 64Q33 40 40 2M45 10Q61 26 89 28Q67 34 49 64Z" />
          <path
            stroke="currentColor"
            strokeWidth="1.4"
            fill="none"
            d="M41 2L48 76M4 86Q25 83 91 86M33 90H68M39 95H56"
          />
        </g>
      );
    case "cake":
      return (
        <g stroke="currentColor" strokeWidth="2.2" fill="none">
          <ellipse cx="50" cy="80" rx="47" ry="12" />
          <path fill="#fff4dc" d="M14 43V78C19 91 86 86 86 77V43Z" />
          <ellipse cx="50" cy="43" rx="36" ry="10" fill="#ffb3af" />
          <path d="M14 51q8 18 17 5q9 18 19 3q10 15 20-3q8 13 16-5M19 75Q52 84 81 75" />
          {repeat(3, (i) => (
            <g transform={`translate(${32 + i * 18} ${i % 2 ? 0 : 5})`}>
              <path d="M-3 37V17H3V37Z" fill="#fefad1" />
              <path d="M0 12Q-6 11 1 1Q7 12 0 12" fill="#ff991f" />
            </g>
          ))}
        </g>
      );
    case "plate":
      return (
        <g stroke="currentColor" fill="none" strokeWidth="1.7">
          <circle cx="50" cy="50" r="34" />
          <circle cx="50" cy="50" r="26" />
          <path d="M8 92V41Q1 40 3 11M8 41Q15 41 12 11M8 12V40M94 92V9Q86 14 88 52H94" />
          <g transform="translate(26 28) scale(.46)" fill="currentColor" stroke="none">
            <Sprig palm={false} />
          </g>
        </g>
      );
    case "cherry":
      return (
        <>
          <path d="M20 68Q50 46 54 12Q64 29 73 66" fill="none" stroke="#334a23" strokeWidth="3" />
          <path d="M54 12Q23 0 16 30Q44 34 54 12" fill="#548932" />
          {repeat(2, (i) => (
            <g transform={`translate(${23 + 51 * i} ${72 - 7 * i})`}>
              <path d="M0-15C-26-24-29 19-3 21C21 27 34-22 0-15" />
              <path
                d="M-13 0Q-12-6-8-7"
                stroke="white"
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
          ))}
        </>
      );
    case "star":
      return <path d="M50 0Q53 46 100 50Q54 53 50 100Q46 54 0 50Q46 45 50 0" />;
    case "sun":
      return (
        <>
          {repeat(20, (i) => (
            <path transform={`rotate(${18 * i} 50 50)`} d="M45 29Q54 16 50 0Q62 12 55 29L50 54Z" />
          ))}
          <circle r="26" cx="50" cy="50" />
        </>
      );
    case "heart":
      return <path d="M50 95C42 84 -15 38 8 13Q30-6 50 23Q72-6 92 13C116 38 58 84 50 95Z" />;
    case "cloth":
      return (
        <>
          {repeat(8, (i) => (
            <g transform={`translate(${i * 12.5} 0) scale(.125 1)`}>
              <path
                fillRule="evenodd"
                d="M0 50L50 4 100 50 50 96ZM19 50L50 21 81 50 50 79ZM36 50L50 37 64 50 50 63Z"
              />
              <path d="M0 8L20 8 0 28ZM100 8H80L100 28ZM0 92H20L0 72ZM100 92H80L100 72Z" />
            </g>
          ))}
        </>
      );
    case "check":
      return (
        <>
          {repeat(9, (i) => (
            <g opacity=".48">
              <rect x={i * 12} width="6" height="100" />
              <rect y={i * 12} height="6" width="100" />
            </g>
          ))}
        </>
      );
    case "wash":
      return (
        <>
          {repeat(23, (i) => (
            <path
              opacity={i % 4 === 0 ? 0.1 : 0.052}
              transform={`rotate(${i * 17} 50 50) translate(${(i % 7) - 3} ${(i % 5) - 2})`}
              d="M13 32C10 16 27 12 45 13Q65 2 78 23Q99 38 87 55C97 74 75 86 61 85Q41 98 33 85Q8 81 14 69C0 49 17 51 13 32Z"
            />
          ))}
        </>
      );
    case "grain":
      return <image href="/fibre.webp" height="100" width="100" preserveAspectRatio="none" />;
    case "wave":
      return <path d="M0 59Q23 -9 46 33T100 14V100H0Z" />;
    case "oval":
      return <ellipse rx="50" ry="50" cx="50" cy="50" />;
    case "arch":
      return <path d="M0 100V50A50 50 0 0 1 100 50V100Z" />;
    case "rule":
    case "box":
      return <rect width="100" height="100" />;
    default:
      return <Engraving name={name} />;
  }
}
export function Art({ name, w, h, fill }: { name: Asset; w: number; h: number; fill: string }) {
  return (
    <g transform={`scale(${w / 100} ${h / 100})`} fill={fill}>
      <Drawing name={name} />
    </g>
  );
}

import type { ReactNode } from "react";
import type { Asset } from "./document";

// Drawings share a 100-unit plate. Use the layer ink for the outline and
// inherit its paint on solid areas, including Studio gradients.
function line(d: string, width = 1.8) {
  return (
    <path
      d={d}
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
function row(n: number, step: number, shape: ReactNode) {
  return Array.from({ length: n }, (_, i) => (
    <g key={i} transform={`translate(${i * step} 0)`}>
      {shape}
    </g>
  ));
}
function radial(n: number, shape: ReactNode) {
  return Array.from({ length: n }, (_, i) => (
    <g key={i} transform={`rotate(${(i * 360) / n} 50 50)`}>
      {shape}
    </g>
  ));
}
function pair(shape: ReactNode) {
  return (
    <>
      {shape}
      <g transform="translate(100 0) scale(-1 1)">{shape}</g>
    </>
  );
}
export function Engraving({ name }: { name: Asset }) {
  switch (name) {
    case "swans":
      return (
        <>
          {pair(
            <>
              <path d="M4 42Q19 55 32 57C35 51 17 28 32 19Q44 11 48 27L42 28C38 16 28 26 33 35C46 55 53 57 45 73Q11 85 4 42Z" />
              {line("M10 81H44M27 87H49M41 26L49 31", 1.5)}
              <path
                d="M11 54Q20 66 35 65M18 65Q26 72 37 70"
                stroke="#ffe9c1"
                strokeWidth="1.1"
                fill="none"
              />
            </>,
          )}
        </>
      );
    case "case":
      return (
        <>
          {line(
            "M10 57V19Q50 1 90 19V57M10 57Q49 46 90 57L82 86Q50 95 18 86ZM12 59Q50 76 88 59",
            3,
          )}
          <circle cx="50" cy="44" r="15" fill="none" stroke="currentColor" strokeWidth="4" />
          <path d="M39 22L44 17H56L61 22L50 33ZM42 67H58V76H42Z" />
        </>
      );
    case "candles":
      return (
        <>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${17 + i * 32} ${i === 1 ? 0 : 13})`}>
              <path d="M0 23Q-12 20 0 2Q14 18 0 23Z" />
              <rect x="-9" y="29" width="18" height={i === 1 ? 65 : 52} />
              <path d="M-9 46L9 36M-9 61L9 51M-9 76L9 66" stroke="#ffe9bd" strokeWidth="5" />
            </g>
          ))}
        </>
      );
    case "book":
      return (
        <>
          {line(
            "M50 29Q35 12 11 17V73Q31 69 50 84Q69 69 89 73V17Q65 12 50 29V84M5 23V80Q34 78 50 89Q66 78 95 80V23",
            2.5,
          )}
          {pair(
            <>
              {[30, 39, 48, 57].map((y) => (
                <path
                  key={y}
                  d={`M18 ${y}q12-1 24 5`}
                  stroke="currentColor"
                  strokeWidth="1.4"
                  fill="none"
                />
              ))}
            </>,
          )}
        </>
      );
    case "cloche":
      return (
        <>
          <path d="M9 67Q12 30 50 29Q88 30 91 67ZM2 72H98L84 81H16ZM43 18H57L53 30H47Z" />
          <path d="M19 58Q24 41 39 38" stroke="#fff1cc" strokeWidth="3" fill="none" />
          {line("M30 87H70M8 19L17 28M83 28L93 18M71 20L75 9M24 9L28 20", 2.4)}
        </>
      );
    case "tower":
      return (
        <>
          <path d="M10 94V45L36 32V94ZM41 94V19L71 4V94ZM76 94V35L91 44V94Z" />
          {row(3, 7, <path stroke="#f9edd2" strokeWidth="2" d="M17 46V87M49 23V87" />)}
        </>
      );
    case "podium":
      return (
        <>
          <path d="M9 32H91L83 47H17ZM25 52H75L69 88H31ZM22 92H78V97H22Z" />
          {line("M28 34Q29 7 47 14M42 12L51 15", 3)}
          <path d="M49 58L53 67L62 69L54 73L49 82L45 73L37 69L45 66Z" fill="#fff2cc" />
          {line("M63 18L73 10M68 25L82 23", 2.4)}
        </>
      );
    case "windmill":
      return (
        <>
          {radial(4, <path d="M50 50Q17 42 20 7Q52 2 50 50L57 2L77 18Z" />)}
          <circle cx="50" cy="50" r="7" fill="#ffda91" />
        </>
      );
    case "doves":
      return (
        <>
          {pair(
            <>
              <path d="M47 42Q37 27 31 43C20 37 22 20 4 9L8 23 1 18Q5 35 13 39L4 36Q10 49 23 52L9 68 23 65 26 72Q30 61 36 57C43 55 39 41 47 42Z" />
              <circle cx="38" cy="39" r="1.1" fill="#fff3ce" />
              {line("M9 22Q17 40 29 45M10 36Q14 42 24 46", 0.7)}
            </>,
          )}
          {line("M42 41Q46 52 56 60M58 41Q55 53 44 60M50 55Q34 78 49 91Q65 83 50 55", 1.2)}
          <path d="M50 32Q39 22 45 20Q49 17 50 22Q55 16 57 22Q58 25 50 32" />
        </>
      );
    case "rings":
      return (
        <g fill="none" stroke="currentColor">
          {pair(
            <>
              <circle cx="35" cy="55" r="29" strokeWidth="4" />
              <circle cx="35" cy="55" r="24" strokeWidth="1" />
              <path d="M24 20L21 12M33 18L34 6M42 20L46 12" strokeWidth="2" />
            </>,
          )}
        </g>
      );
    case "lily":
      return (
        <>
          <path
            d="M53 62C45 48 22 52 16 19Q28 27 39 15Q50 3 83 4C60 18 72 44 53 62"
            opacity=".75"
          />
          <path d="M53 62C48 48 17 41 16 19Q33 31 49 26Q59 33 53 62M53 95Q64 65 92 53Q62 84 53 95M52 93Q47 68 17 63Q28 82 52 93" />
          {line("M53 99Q55 69 51 49M52 45Q68 17 80 10", 1.7)}
          {line("M49 38L56 20", 4)}
        </>
      );
    case "jewel":
      return (
        <>
          {line("M27 17L37 7H63L73 17L50 40ZM27 17H73M37 7L50 40L63 7M41 17L50 7L59 17", 2.4)}
          {line("M39 31A32 32 0 1 0 61 31M36 40A25 25 0 1 0 64 40", 2)}
          {pair(<path d="M13 6Q14 19 24 20Q14 22 13 34Q12 22 2 20Q12 19 13 6" />)}
        </>
      );
    case "letter":
      return (
        <>
          {line("M6 41L50 8L94 41V90H6ZM6 41L50 70L94 41M7 89L39 63M93 89L61 63", 2.6)}
          <path d="M50 53C12 24 46 21 50 35C57 19 82 29 50 53" />
        </>
      );
    case "jasmine":
      return (
        <>
          {radial(8, <path d="M50 48Q44 37 42 19Q43 10 50 2Q63 11 58 24Q57 35 50 48" />)}
          {radial(8, <path d="M50 46Q38 29 50 17Q62 30 50 46Z" fill="#fff7da" opacity=".66" />)}
          <circle cx="50" cy="50" r="9" />
        </>
      );
    case "balloons":
      return (
        <>
          {line("M19 47C21 69 66 68 44 97M50 31Q38 54 56 96M81 47C79 64 33 77 59 97", 1.2)}
          {[0, 1, 2].map((i) => (
            <g
              key={i}
              transform={`translate(${19 + 31 * i} ${i === 1 ? 21 : 38}) rotate(${(i - 1) * 19})`}
            >
              <path
                d="M0 20C-15 18-25-18 0-20C25-19 16 18 0 20L4 24H-4Z"
                opacity={i === 1 ? 1 : 0.74}
              />
              <path
                d="M-10-2Q-11-12-3-14"
                fill="none"
                stroke="#fff6dc"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>
          ))}
        </>
      );
    case "parcel":
      return (
        <>
          {line("M50 33C0 33 24-21 50 33C73-17 99 30 50 33ZM7 33H93V50H7ZM13 50V94H87V50", 3)}
          <path d="M41 33H59V94H41Z" />
          {row(3, 10, <path d="M15 52H20V93H15ZM61 52H66V93H61Z" opacity=".6" />)}
        </>
      );
    case "cap":
      return (
        <>
          <path d="M1 33L50 11L99 33L50 54ZM21 47L50 60L79 47V68Q51 86 21 68Z" />
          {line("M51 33L89 41V68", 2.5)}
          <path d="M89 64L95 88H83Z" />
          <path d="M51 33L85 40" stroke="#fff7dc" strokeWidth="1.4" />
        </>
      );
    case "diploma":
      return (
        <g transform="rotate(-26 50 50)">
          {line(
            "M12 31H90Q102 44 90 61H12C-2 61 1 31 12 31Q25 32 18 55Q10 63 9 45Q10 35 14 43M30 55H90",
            2.3,
          )}
          <path d="M40 30H56Q63 41 56 62H40Q48 48 40 30M49 59L31 85L41 81L46 89L53 60L57 88L63 81L71 84L55 57Z" />
        </g>
      );
    case "wreath":
      return (
        <>
          {pair(
            <>
              {line("M55 96Q-12 77 29 9", 1.4)}
              {Array.from({ length: 8 }, (_, i) => (
                <g key={i} transform={`rotate(${i * 17 - 55} 53 47)`}>
                  <path d="M14 50Q1 42 3 29Q14 38 14 50M14 50Q16 37 26 33Q24 45 14 50" />
                </g>
              ))}
            </>,
          )}
        </>
      );
    case "tea":
      return (
        <>
          {line(
            "M24 38C-3 22 2 71 23 62M72 49Q83 52 87 32L99 29Q94 67 73 67M34 81H64L65 87H33Z",
            3,
          )}
          <path d="M23 35Q10 67 32 80H66Q88 65 73 35ZM22 31Q47 10 74 31Z" />
          <circle cx="48" cy="16" r="5" />
          <g stroke="#fff1cc" fill="none" strokeWidth="1.4">
            <path d="M21 44H75M21 66H75M21 55Q26 39 33 55T45 55T57 55T69 55T78 55" />
          </g>
        </>
      );
    case "pear":
      return (
        <>
          <path d="M48 28C32 29 39 42 21 59C-3 91 59 108 79 85C92 62 66 57 62 38Q59 27 48 28M51 21Q25 26 13 6Q36-1 51 21" />
          {line("M50 35Q49 16 64 4", 3)}
          <path
            d="M26 76Q23 68 33 59"
            stroke="#fff4d2"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
        </>
      );
    case "city":
      return (
        <>
          <path d="M0 90V54H14V37H28V15L47 5V49H53V26H72V62H77V40L90 34V74H100V90Z" />
          {row(
            3,
            4,
            <path d="M31 18V86M55 30V86M80 46V86" stroke="#fff5df" strokeWidth="1" opacity=".75" />,
          )}
          {line("M4 94H96M20 98H74", 1.1)}
        </>
      );
    case "bridge":
      return (
        <>
          {line("M0 69H100M20 78V19M80 78V19", 3)}
          {line("M0 55L20 20Q50 90 80 20L100 55M4 84H96M18 89H82M43 94H57", 1.7)}
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              stroke="currentColor"
              d={`M${25 + i * 5} ${55 - 35 * ((i - 5) / 6) ** 2}V69`}
            />
          ))}
        </>
      );
    case "facets":
      return (
        <>
          <path d="M50 0L88 22L50 45L12 22Z" />
          <path opacity=".72" d="M8 27L46 50V97L8 73Z" />
          <path opacity=".45" d="M92 27L54 50V97L92 73Z" />
          {line("M50 0L50 44L9 72M50 44L90 72", 1.1)}
        </>
      );
    case "hall":
      return (
        <>
          {line("M4 85H96M12 91H88M30 97H70", 2)}
          {row(9, 10, <path d="M6 82V39L13 32V82Z" />)}
          {line("M4 36Q50-17 96 36M4 27Q50-23 96 27", 2.5)}
        </>
      );
    case "mic":
      return (
        <>
          <rect x="34" y="6" width="32" height="56" rx="16" />
          {line("M25 37V45A25 25 0 0 0 75 45V37M50 71V91M31 91H69", 4)}
          <path
            d="M34 24H45M34 31H45M34 38H45M55 24H66M55 31H66M55 38H66"
            stroke="#fff5da"
            strokeWidth="2"
          />
          {pair(line("M8 13L19 23M4 33L16 34", 2.6))}
        </>
      );
    case "broadcast":
      return (
        <>
          {[8, 24, 39, 19, 34, 46, 29, 13, 36, 24, 10].map((h, i) => (
            <rect key={i} x={3 + i * 8.8} y={50 - h} width="5.5" rx="2.75" height={h * 2} />
          ))}
        </>
      );
    case "lantern":
      return (
        <>
          {line(
            "M50 1V11M23 31L50 11L77 31L70 78H30ZM23 31H77M39 31L42 78M61 31L58 78M31 81H69M50 78V98M44 87V94M56 87V94",
            2,
          )}
          <path d="M49 65Q39 60 51 44Q49 53 55 56Q59 65 49 65M23 31L50 13L77 31Z" />
        </>
      );
    case "kite":
      return (
        <>
          <path d="M42 3L80 25L40 70L7 25Z" opacity=".36" />
          <path d="M42 3L80 25H41L40 70L7 25H41Z" />
          {line("M40 70C28 87 76 67 64 96", 1.8)}
          <path d="M49 71L62 87L66 74L48 84Z" />
        </>
      );
    case "sprout":
      return (
        <>
          {line("M51 100Q50 49 30 6M46 98Q45 53 7 42M56 100Q52 46 88 19", 1.1)}
          <path d="M38 25Q24 21 25 2Q39 6 38 25M42 44Q25 48 10 26Q28 23 42 44M47 57Q35 25 53 15Q62 36 47 57M56 82Q64 47 93 48Q85 75 56 82M62 49Q58 24 71 7Q79 27 62 49M76 32Q74 12 98 8Q96 28 76 32M44 94Q14 93 6 69Q34 70 44 94M34 63Q6 65 2 39Q23 37 34 63" />
        </>
      );
    case "fan":
      return (
        <>
          {Array.from({ length: 17 }, (_, i) => (
            <path
              key={i}
              d="M50 98L46 22L50 2L54 22Z"
              transform={`translate(25 0) scale(.5 1) rotate(${i * 10 - 80} 50 98)`}
            />
          ))}
        </>
      );
    case "floret":
      return (
        <>
          {radial(9, <ellipse cx="50" cy="27" rx="11" ry="26" />)}
          <circle cx="50" cy="50" r="13" fill="#ffe9b4" />
        </>
      );
    case "scallop":
      return (
        <>
          {radial(16, <circle cx="50" cy="10" r="10" />)}
          <circle cx="50" cy="50" r="41" />
        </>
      );
    case "flash":
      return (
        <>
          {radial(14, <path d="M50 0L40 54H60Z" />)}
          <circle cx="50" cy="50" r="28" />
        </>
      );
    case "beams":
      return <>{radial(36, <path d="M49 2L50 46L51 2Z" />)}</>;
    case "orbit":
      return (
        <ellipse
          cx="50"
          cy="50"
          rx="49"
          ry="49"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      );
    case "braid":
      return (
        <>
          {radial(
            30,
            <path d="M50 49L47 10L50 1L53 10ZM45 5L49 27L50 36L40 12Z" fillRule="evenodd" />,
          )}
          {[20, 25, 32, 43, 48].map((r) => (
            <circle
              key={r}
              r={r}
              cx="50"
              cy="50"
              stroke="currentColor"
              strokeWidth="1"
              fill="none"
            />
          ))}
        </>
      );
    case "archway":
      return (
        <>
          <path
            fillRule="evenodd"
            d="M2 100V32Q2 9 50 1Q98 9 98 32V100ZM16 100V37Q16 18 50 11Q84 18 84 37V100Z"
          />
          {line("M21 100V39Q21 20 50 16Q79 20 79 39V100M4 43H17M83 43H96", 1.6)}
          {pair(<path d="M9 48L13 65L9 82L5 65ZM9 20L12 27L9 34L6 27Z" fill="#ffeab7" />)}
        </>
      );
    case "hill":
      return <path d="M0 53Q28 67 48 32Q77-11 100 7V100H0Z" />;
    case "lace":
      return <>{row(10, 10, line("M0 0Q5 194 10 0M3 10Q5 94 7 10", 0.55))}</>;
    case "loops":
      return line(
        "M0 53C35 41 18 5 15 41S43 82 30 37S7 72 50 51S90 82 73 65S75 12 81 43S88 61 100 45",
        2,
      );
  }
}

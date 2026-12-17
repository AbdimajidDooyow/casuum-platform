import s from "./letter.module.css";

export function Bloom() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" fill="currentColor">
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${36 * i} 50 50)`}
          d="M50 42C46 33 29 4 50 3C71 4 54 33 50 42"
        />
      ))}
      <circle cx="50" cy="50" r="6" />
    </svg>
  );
}

export function Letter({
  label,
  hint,
  onOpen,
  opening,
}: {
  label: string;
  hint: string;
  onOpen: () => void;
  opening: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={hint + " — " + label}
      aria-haspopup="dialog"
      className={s.letter}
      onClick={onOpen}
      data-opening={opening}
    >
      <span className={s.envelope} aria-hidden="true">
        <span className={s.inside} />
        <span className={s.note}>
          <Bloom />
        </span>
        <span className={s.sides} />
        <span className={s.fold} />
        <span className={s.flap}>
          <svg viewBox="0 0 400 153" fill="none">
            <defs>
              <linearGradient id="linen" x2=".1" y2="1">
                <stop stopColor="#fff6df" />
                <stop offset=".6" stopColor="#fff1d4" />
                <stop offset="1" stopColor="#eacda0" />
              </linearGradient>
            </defs>
            <path d="M0 0H400L213 146Q200 156 187 146Z" fill="url(#linen)" />
            <path d="M11 5L189 143Q200 151 211 143L389 5Z" stroke="#d7a95c" strokeWidth="1.3" />
            <path d="M23 9L191 139Q200 146 209 139L377 9Z" stroke="#d7a95c" strokeWidth=".7" />
          </svg>
        </span>
        <span className={s.wax}>
          <span>
            <Bloom />
          </span>
        </span>
      </span>
      <span className={s.hint} aria-hidden="true">
        {hint}
        <svg
          viewBox="0 0 100 54"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M94 4C86 41 42 48 36 27C33 15 49 15 47 28C45 44 22 50 4 40M18 35L3 40L13 51" />
        </svg>
      </span>
    </button>
  );
}

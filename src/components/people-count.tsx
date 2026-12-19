"use client";
import { useId, useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { Locale } from "@/i18n/locale";
import s from "./event-book.module.css";
import styles from "./people-count.module.css";

type Props = {
  label: string;
  lang: Locale;
  name: string;
  max: number;
  initial?: number;
  value?: string;
  onChange?: (value: string) => void;
};

export function PeopleCount({ label, lang, name, max, initial = 1, value, onChange }: Props) {
  const id = useId();
  const [local, setLocal] = useState(String(initial));
  const current = value ?? local;
  const change = onChange ?? setLocal;
  const so = lang === "so";
  const number = Number(current);
  const step = (delta: number) =>
    change(String(Math.min(max, Math.max(1, Math.trunc(number) + delta))));
  return (
    <div className={s.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.counter}>
        <button
          type="button"
          disabled={number <= 1}
          aria-label={so ? "Hal qof ka jar" : "Remove one person"}
          onClick={() => step(-1)}
        >
          <Minus size={18} aria-hidden />
        </button>
        <input
          required
          id={id}
          name={name}
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          value={current}
          onChange={(e) => change(e.target.value)}
        />
        <button
          type="button"
          disabled={number >= max}
          aria-label={so ? "Hal qof ku dar" : "Add one person"}
          onClick={() => step(1)}
        >
          <Plus size={18} aria-hidden />
        </button>
      </div>
    </div>
  );
}

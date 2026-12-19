"use client";

import { useId, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { X } from "lucide-react";
import s from "./event-book.module.css";

export function ActionDialog({
  label,
  cancel,
  prominent = false,
  children,
}: {
  label: string;
  cancel: string;
  prominent?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className={prominent ? s.primary : s.quiet}
        onClick={() => dialog.current?.showModal()}
      >
        {label}
      </button>
      <dialog ref={dialog} aria-labelledby={titleId} className={s.dialog}>
        <header>
          <h2 id={titleId} className={s.sectionTitle}>
            {label}
          </h2>
          <button
            type="button"
            className={s.dismiss}
            aria-label={cancel}
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
        </header>
        {children}
      </dialog>
    </>
  );
}

export function SubmitButton({
  children,
  name,
  value,
  formNoValidate,
}: {
  children: ReactNode;
  name?: string;
  value?: string;
  formNoValidate?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      className={s.primary}
      disabled={pending}
      aria-busy={pending}
      name={name}
      value={value}
      formNoValidate={formNoValidate}
    >
      {children}
    </button>
  );
}

"use client";

import { ChevronDown } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { InvitationArtwork } from "./invitation-artwork";
import styles from "./landing-experience.module.css";

export function HeroInvitation() {
  const [revealed, setRevealed] = useState(false);
  const invitationId = useId();
  const reducedMotion = useReducedMotion();
  const duration = reducedMotion ? 0 : 0.62;
  const lead = reducedMotion ? 0 : 0.2;

  return (
    <div className={styles.letterpress} role="group" aria-label="Interactive invitation preview">
      <button
        className={styles.letterTrigger}
        type="button"
        onClick={() => setRevealed((open) => !open)}
        aria-expanded={revealed}
        aria-controls={invitationId}
      >
        <span className={styles.letterStage} aria-hidden="true" data-open={revealed}>
          <span className={styles.envelope}>
            <span className={styles.envelopeBack} />
            <motion.span
              className={styles.letterCard}
              initial={false}
              animate={{
                y: revealed ? "-46%" : "4%",
                opacity: revealed ? 1 : 0,
                rotate: revealed ? -5 : 1,
              }}
              transition={{ duration, delay: revealed ? lead : 0, ease: [0.2, 0.65, 0.2, 1] }}
            >
              <InvitationArtwork />
            </motion.span>
            <svg
              className={styles.envelopeFront}
              viewBox="0 0 620 378"
              preserveAspectRatio="none"
              fill="none"
            >
              <path className={styles.envelopePocket} d="M0 0 310 209 620 0V378H0Z" />
              <path
                className={styles.envelopeSeams}
                d="M0 378 225 151m395 227L395 151M0 0l310 209L620 0"
              />
              <path className={styles.envelopeKeyline} d="M7 14v357h606V14" />
            </svg>
            <motion.span
              className={styles.envelopeFlap}
              initial={false}
              animate={{ rotateX: revealed ? 174 : 0, scaleY: revealed ? 0.67 : 1 }}
              transition={{ duration: reducedMotion ? 0 : 0.58, ease: [0.32, 0.04, 0.28, 1] }}
            />
            <motion.span
              className={styles.seal}
              initial={false}
              animate={{ opacity: revealed ? 0 : 1, scale: revealed ? 0.88 : 1 }}
              transition={{ duration: reducedMotion ? 0 : 0.23 }}
            >
              <svg viewBox="0 0 52 52" fill="none">
                <circle cx="26" cy="26" r="21" />
                <path d="M26 12q1 11 14 14-13 3-14 14-2-11-14-14 12-3 14-14Z" />
                <path d="M26 21v10m-5-5h10" />
              </svg>
            </motion.span>
            <span className={styles.envelopeRecipient}>For Alex Morgan</span>
          </span>
        </span>
        <span className={styles.letterLabel}>
          {revealed ? "Close the invitation" : "Open the wedding invitation"}
          <ChevronDown className={styles.letterArrow} size={17} aria-hidden="true" />
        </span>
      </button>
      <span className="sr-only" id={invitationId} hidden={!revealed}>
        Clara and Julien invite you to their wedding on 20 June 2027.
      </span>
    </div>
  );
}

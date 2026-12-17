import { ArrowDown, ArrowRight, ArrowUp, Mail, QrCode } from "lucide-react";
import Link from "next/link";
import { InvitationArtwork, invitationDesigns } from "@/components/invitation-artwork";
import { HeroInvitation } from "@/components/landing-experience";
import styles from "./page.module.css";

function Wordmark() {
  return (
    <a href="#top" className={styles.wordmark} aria-label="Casuum home">
      casuum<span>.</span>
    </a>
  );
}

const steps = [
  {
    title: "Send a personal invitation",
    description: "Add your event details to a design, then share a personal link with each guest.",
  },
  {
    title: "Plan with your people",
    description:
      "Share one guest list with family or co-hosts so everyone works from the same details.",
  },
  {
    title: "Keep track of replies",
    description:
      "Guests RSVP from their invitation. See who has accepted, declined, or still needs a reminder.",
  },
];

function GuestListExample() {
  return (
    <table className={styles.guestList}>
      <caption>
        <span className={styles.eyebrow}>Sample guest list</span>
        <span className={styles.eventName}>Clara &amp; Julien</span>
      </caption>
      <thead>
        <tr>
          <th scope="col">Guest</th>
          <th scope="col">RSVP</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Alex Morgan</th>
          <td>Attending</td>
        </tr>
        <tr>
          <th scope="row">Sofia Reyes</th>
          <td>Awaiting reply</td>
        </tr>
        <tr>
          <th scope="row">Jules Davis</th>
          <td>Declined</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={2}>
            Shared with Amélie Laurent <span className={styles.cohostRole}>Co-host</span>
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

function InvitationCollection() {
  return (
    <section id="invitations" className={styles.collection} aria-labelledby="collection-title">
      <div className={styles.collectionHeader}>
        <div>
          <p className={styles.eyebrow}>The invitation collection</p>
          <h2 id="collection-title" className={styles.sectionTitle}>
            Set the <em>tone.</em>
          </h2>
        </div>
        <p>
          From a small dinner to a room full of family, the invitation gives guests their first
          sense of the occasion.
        </p>
      </div>
      <ul className={styles.collectionCards} role="list">
        {invitationDesigns.map((design) => (
          <li key={design.id}>
            <figure>
              <div className={styles.cardMat} data-design={design.id}>
                <InvitationArtwork design={design} />
              </div>
              <figcaption className={styles.designCaption}>
                <span>{design.category}</span>
                <strong>{design.name}</strong>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GuestPassExample() {
  return (
    <div className={styles.guestPass} role="group" aria-label="Sample guest pass">
      <div className={styles.passBody}>
        <span className={styles.passLabel}>Personal guest pass</span>
        <strong>Clara &amp; Julien</strong>
        <span>
          Alex Morgan <span aria-hidden="true">·</span> 20 June 2027
        </span>
      </div>
      <div className={styles.passStub}>
        <QrCode size={43} strokeWidth={1.25} aria-hidden="true" />
        <span className={styles.passLabel}>Sample</span>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div id="top">
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={styles.masthead}>
          <Wordmark />
          <nav className={styles.navigation} aria-label="Main navigation">
            <a className={styles.textLink} href="#invitations">
              Invitations
            </a>
            <a className={styles.textLink} href="#how-it-works">
              How it works
            </a>
            <Link className={`${styles.textLink} ${styles.appLink}`} href="/en/events">
              Open app
            </Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>Digital invitations &amp; events</p>
              <h1 id="hero-title" className={styles.heroTitle}>
                You’re <em>invited.</em>
              </h1>
              <p className={styles.heroDescription}>
                Create digital invitations, plan with your co-hosts, and manage RSVPs and check-in
                in one place.
              </p>
              <div className={styles.heroLinks}>
                <Link className={styles.heroAction} href="/en/auth/register">
                  Create an account <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <a className={styles.heroTour} href="#how-it-works">
                  See how it works <ArrowDown size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
            <div className={styles.heroProduct}>
              <HeroInvitation />
            </div>
          </div>
        </section>

        <InvitationCollection />

        <section id="how-it-works" className={styles.workflow} aria-labelledby="workflow-title">
          <div className={styles.workflowInner}>
            <div className={styles.workflowIntro}>
              <p className={styles.eyebrow}>How it works</p>
              <h2 id="workflow-title" className={styles.sectionTitle}>
                Make it <em>yours.</em>
                <span>Plan it together.</span>
              </h2>
            </div>
            <ol className={styles.steps} role="list">
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span className={styles.stepNumber} aria-hidden="true">
                    0{index + 1}
                  </span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className={styles.workflowExample}>
              <GuestListExample />
            </div>
          </div>
        </section>

        <section id="at-the-door" className={styles.admission} aria-labelledby="admission-title">
          <div className={styles.admissionInner}>
            <div className={styles.admissionCopy}>
              <p className={styles.eyebrow}>At the door</p>
              <h2 id="admission-title" className={styles.sectionTitle}>
                Glad you <em>made it.</em>
              </h2>
              <p>
                Guests receive a personal QR pass. A quick scan at the entrance checks them in
                against your guest list, so you can spend more time welcoming people.
              </p>
            </div>
            <GuestPassExample />
          </div>
        </section>

        <section className={styles.closing} aria-labelledby="closing-title">
          <div className={styles.closingInner}>
            <span className={styles.closingMark}>
              <Mail size={28} strokeWidth={1.25} aria-hidden="true" />
            </span>
            <h2 id="closing-title" className={styles.sectionTitle}>
              What are we <em>celebrating?</em>
            </h2>
            <Link className={styles.closingAction} href="/en/events">
              Open the app <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.masthead}>
          <Wordmark />
          <a className={styles.textLink} href="#top">
            Back to top <ArrowUp size={15} aria-hidden="true" />
          </a>
        </div>
      </footer>
    </div>
  );
}

import { InvitationOrnament } from "./invitation-ornament";
import styles from "./landing-experience.module.css";

export const invitationDesigns = [
  {
    id: "garden",
    name: "The Garden Letter",
    category: "Wedding",
    occasion: "Together with their families",
    title: "Clara & Julien",
    date: "20 June 2027",
  },
  {
    id: "midnight",
    name: "After Hours",
    category: "Private dinner",
    occasion: "A dinner invitation",
    title: "After Hours",
    date: "17 July 2027",
  },
  {
    id: "blue",
    name: "Something Blue",
    category: "Birthday",
    occasion: "Come celebrate",
    title: "A little more life",
    date: "7 August 2027",
  },
  {
    id: "commencement",
    name: "With Honours",
    category: "Graduation",
    occasion: "The graduating class",
    title: "Class of 2027",
    date: "12 September 2027",
  },
  {
    id: "assembly",
    name: "The Assembly",
    category: "Professional",
    occasion: "An evening of conversation",
    title: "The Assembly",
    date: "16 October 2027",
  },
] as const;

export type InvitationDesign = (typeof invitationDesigns)[number];

export function InvitationArtwork({
  design = invitationDesigns[0],
}: {
  design?: InvitationDesign;
}) {
  return (
    <span className={styles.artwork} data-design={design.id}>
      <InvitationOrnament design={design.id} />
      <span className={styles.artworkText}>
        <span>{design.occasion}</span>
        <strong>{design.title}</strong>
        <span className={styles.invitationDate}>{design.date}</span>
      </span>
    </span>
  );
}

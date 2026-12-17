import localFont from "next/font/local";
import { Landing } from "@/features/landing/landing";

import "@fontsource-variable/manrope";
const hand = localFont({
  src: "./fonts/caveat.woff2",
  preload: false,
  weight: "600",
  variable: "--font-note",
  display: "swap",
});

export const metadata = {
  icons: { icon: "/casuum-invite.svg" },
  title: "Casuum — Digital invitations and guest lists",
  description:
    "Design a personal invitation, share a link with each guest, track replies and welcome guests with digital passes.",
};

export default function HomePage() {
  return (
    <div className={hand.variable}>
      <Landing />
    </div>
  );
}

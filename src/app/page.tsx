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
    "Design a personal invitation, share it on WhatsApp, plan with family and welcome guests with a digital pass.",
};

export default function HomePage() {
  return (
    <div className={hand.variable}>
      <Landing />
    </div>
  );
}

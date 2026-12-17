import localFont from "next/font/local";
import { Landing } from "@/features/landing/landing";

const display = localFont({
  src: [
    { path: "./fonts/fraunces.woff2", weight: "720", style: "normal" },
    { path: "./fonts/fraunces-italic.woff2", weight: "650", style: "italic" },
  ],
  variable: "--font-poster",
  display: "swap",
});

const hand = localFont({
  src: "./fonts/caveat.woff2",
  preload: false,
  weight: "600",
  variable: "--font-note",
  display: "swap",
});

export const metadata = {
  icons: { icon: "/casuum-flower.svg" },
  title: "Casuum — Digital invitations for Somali celebrations",
  description:
    "Design a personal invitation, share it on WhatsApp, plan with family and welcome guests with a digital pass.",
};

export default function HomePage() {
  return (
    <div className={display.variable + " " + hand.variable}>
      <Landing />
    </div>
  );
}

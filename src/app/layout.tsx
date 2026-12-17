import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "@/styles/globals.css";

const editorial = localFont({
  src: [
    { path: "./fonts/cormorant.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/cormorant-italic.woff2", weight: "400 700", style: "italic" },
  ],
  variable: "--font-editorial",
  display: "swap",
});

const sans = localFont({
  src: "./fonts/dm-sans.woff2",
  weight: "400 700",
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Casuum — Invitations worth opening",
  description:
    "Create a personal digital invitation, plan the guest list together, and welcome everyone with Casuum.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${editorial.variable} ${sans.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}

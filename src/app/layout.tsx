import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "FINAI SOLUTIONS", template: "%s – FINAI SOLUTIONS" },
  description:
    "Navigate the full spectrum of artificial intelligence. From foundational models to real-world applications — gain mastery that transforms how you think, create, and lead.",
  // Not live yet: every page is noindex (CLAUDE.md, deploy rules). Also sent as X-Robots-Tag header.
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export const viewport: Viewport = {
  themeColor: "#fbfbfd",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}

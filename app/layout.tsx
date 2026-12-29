import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const display = Inter({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Sunny Modi — Frontend Developer",
  description: "Portfolio of Sunny Modi, a frontend developer building React.js and Next.js products, AI interfaces and SaaS platforms.",
  icons: { icon: [{ url: "/brand-icon/svg", type: "image/svg+xml" }], apple: [{ url: "/brand-icon/apple", sizes: "180x180", type: "image/png" }] },
};
export const viewport: Viewport = { themeColor: "#0a0a0b", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

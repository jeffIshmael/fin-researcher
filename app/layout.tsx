import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { IrisAuthProvider } from "@/components/iris/privy-provider";

// Served from our own origin: faster on slow networks, and no extra domain to declare to MiniPay.
const figtree = localFont({ src: "./fonts/Figtree.woff2", weight: "300 900", variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: "Iris: your personal financial agent",
  description: "Understand your money. Ask about your wallet, find any transaction, and see where your money goes.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#101010",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-theme is applied on the client from the saved setting.
    <html lang="en" className={figtree.variable} suppressHydrationWarning>
      <body className="antialiased">
        <IrisAuthProvider>{children}</IrisAuthProvider>
      </body>
    </html>
  );
}

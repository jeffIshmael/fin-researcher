import type { Metadata, Viewport } from "next";
import "./globals.css";
import { IrisAuthProvider } from "@/components/iris/privy-provider";
import { Analytics } from "@vercel/analytics/next"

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
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <IrisAuthProvider>{children}
          <Analytics />
        </IrisAuthProvider>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "@/components/ui/toaster";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Providers } from "./providers";
import "./globals.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Avail Bridge",
  description: "Bridge AVAIL between Avail, Ethereum and Base.",
};

export const viewport: Viewport = {
  themeColor: "#060708",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body className="flex min-h-dvh flex-col bg-bridge-bg font-sans text-white antialiased">
        <Providers>
          <SiteHeader />
          {children}
          <SiteFooter />
          <Toaster />
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}

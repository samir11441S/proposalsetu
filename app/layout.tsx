import type { Metadata, Viewport } from "next";
import { Hind_Siliguri } from "next/font/google";
import { SiteFooter, SiteHeader } from "@/components/site";
import { WorkspaceProvider } from "@/components/workspace";
import "./globals.css";

const hind = Hind_Siliguri({ variable: "--font-hind", subsets: ["latin"], weight: ["400", "600"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "ProposalSetu: read every call, miss nothing, submit on time", template: "%s | ProposalSetu" },
  description: "ProposalSetu reads grant calls and tenders in English and Bangla, finds every requirement with its line number, checks documents and budget, and plans the submission.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0c3a2c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={hind.variable}>
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
        <WorkspaceProvider>
          <SiteHeader />
          <main id="main" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">{children}</main>
          <SiteFooter />
        </WorkspaceProvider>
      </body>
    </html>
  );
}

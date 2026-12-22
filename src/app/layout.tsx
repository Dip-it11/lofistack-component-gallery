import type { Metadata } from "next";
import Link from "next/link";
import { GeistSans } from "geist/font/sans";
import localFont from "next/font/local";
import { absolute, shareImage, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import "./globals.css";

/** Display face for headings — loaded with next/font so it is preloaded and swaps without a layout jump. */
const bebas = localFont({
  src: "../../node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2",
  variable: "--font-bebas",
  display: "swap",
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(absolute()),
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  alternates: { canonical: absolute() },
  openGraph: { type: "website", siteName: SITE_NAME, title: SITE_NAME, description: SITE_DESCRIPTION, url: absolute(), images: [shareImage("", SITE_NAME)] },
  twitter: { card: "summary_large_image", title: SITE_NAME, description: SITE_DESCRIPTION, images: [absolute("og.png")] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${bebas.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              <span className="font-display text-2xl leading-none tracking-[0.06em] text-brand">LOFISTACK</span>
              <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-brand">
                Gallery
              </span>
            </Link>
            <nav aria-label="Primary" className="flex items-center gap-1 text-sm">
              <Link
                href="/components/"
                className="rounded-md px-3 py-2 font-medium text-muted transition hover:bg-brand-soft hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
              >
                Components
              </Link>
            </nav>
          </div>
        </header>
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>Lofistack Component Gallery · 90 Day Build Challenge — Track A</p>
            <p>React · Next.js · TypeScript · Tailwind CSS</p>
          </div>
        </footer>
      </body>
    </html>
  );
}

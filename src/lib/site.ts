import type { Metadata } from "next";
import { componentLabel, type ComponentEntry } from "@/lib/registry";

/** Where the site is published. The deploy workflow sets NEXT_PUBLIC_BASE_PATH from the repo name. */
export const SITE_ORIGIN = process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "https://dip-it11.github.io";
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const SITE_NAME = "Lofistack Component Gallery";
export const SITE_DESCRIPTION = "Reusable, accessible React components built week by week for the 90 Day Build Challenge, each with a live preview, code, prompt and agent log.";

/** Absolute URL for a path inside the site ("components/x/" → https://…/lofistack-component-gallery/components/x/). */
export const absolute = (path = "") => `${SITE_ORIGIN}${BASE_PATH}/${path.replace(/^\//, "")}`;

/** The 1200×630 share image generated next to each page (…/og.png). */
export const shareImage = (path: string, alt: string) => ({ url: absolute(`${path}og.png`), width: 1200, height: 630, alt });

/** Search snippets are cut at ~160 characters — shorten on a word boundary. */
export function metaDescription(text: string, max = 158) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:—–-]+$/, "") + "…";
}

/** Full metadata for a component page: canonical URL, share card text and the generated share image. */
export function componentMetadata(entry: ComponentEntry): Metadata {
  const title = `${entry.name} — ${componentLabel(entry)}`;
  const description = metaDescription(entry.summary);
  const url = absolute(`components/${entry.slug}/`);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: SITE_NAME, title, description, url, images: [shareImage(`components/${entry.slug}/`, entry.name)] },
    twitter: { card: "summary_large_image", title, description, images: [absolute(`components/${entry.slug}/og.png`)] },
  };
}

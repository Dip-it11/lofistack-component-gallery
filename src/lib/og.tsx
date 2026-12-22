import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { Thumbnail } from "@/components/site/ComponentCard";
import { componentLabel, getComponent } from "@/lib/registry";

export const OG_SIZE = { width: 1200, height: 630 };

const fonts = async () => {
  const nm = join(process.cwd(), "node_modules");
  const [display, regular, medium] = await Promise.all([
    readFile(join(nm, "@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff")),
    readFile(join(nm, "geist/dist/fonts/geist-sans/Geist-Regular.ttf")),
    readFile(join(nm, "geist/dist/fonts/geist-sans/Geist-Medium.ttf")),
  ]);
  return [
    { name: "Bebas", data: display, weight: 400 as const, style: "normal" as const },
    { name: "Geist", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Geist", data: medium, weight: 500 as const, style: "normal" as const },
  ];
};

/* ---------- tiny React-element → SVG string serialiser (react-dom/server isn't allowed in image routes) ---------- */
const KEEP_CAMEL = new Set(["viewBox", "textLength", "lengthAdjust", "gradientTransform", "gradientUnits", "patternUnits", "preserveAspectRatio"]);
const attr = (k: string) => (KEEP_CAMEL.has(k) ? k : k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()));
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
function toSVG(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return esc(String(node));
  if (Array.isArray(node)) return node.map(toSVG).join("");
  if (!isValidElement(node)) return "";
  const { children, className, style, ...props } = node.props as Record<string, unknown> & { children?: ReactNode; className?: string; style?: Record<string, string | number> };
  void className;
  if (node.type === Fragment) return toSVG(children);
  if (typeof node.type === "function") return toSVG((node.type as (p: unknown) => ReactNode)(node.props));
  const a = Object.entries(props)
    .filter(([k, v]) => v !== undefined && v !== null && v !== false && !k.startsWith("on") && k !== "key")
    .map(([k, v]) => ` ${attr(k)}="${esc(String(v))}"`)
    .join("");
  const st = style ? ` style="${esc(Object.entries(style).map(([k, v]) => `${attr(k)}:${v}`).join(";"))}"` : "";
  return `<${node.type}${a}${st}>${toSVG(children)}</${node.type}>`;
}

const clamp = (t: string, n: number) => (t.length > n ? t.slice(0, t.lastIndexOf(" ", n)) + "…" : t);

/** 1200×630 share card. Pass a component slug, or a title/subtitle for site pages. */
export async function ogImage({ slug, title, subtitle, eyebrow }: { slug?: string; title?: string; subtitle?: string; eyebrow?: string }) {
  const entry = slug ? getComponent(slug) : undefined;
  // Thumbnail is a plain SVG component (no hooks): serialise it to an SVG string and embed it as an image.
  const art = slug ? (Thumbnail({ slug }) as ReactElement | null) : null;
  const svg = art && isValidElement(art) && art.type === "svg" ? toSVG(art).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg" width="840" height="472"') : null;
  const thumb = !slug ? null : svg ? (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={420} height={236} />
  ) : (
    <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", fontFamily: "Bebas", fontSize: 76, letterSpacing: 4, color: "#351367" }}>LOFISTACK</div>
  );
  const heading = (entry?.name ?? title ?? "").replace(/^⌘K\s*/, ""); // the share-card fonts have no ⌘ glyph
  const titleSize = heading.length > 12 ? 88 : 112;
  const twoLines = heading.length * 0.38 * titleSize > (slug ? 640 : 1040); // Bebas is ~0.38em per letter
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fbf8f1", color: "#1d1430", fontFamily: "Geist", padding: 64, position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: thumb ? 40 : 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontFamily: "Bebas", fontSize: 40, letterSpacing: 2, color: "#351367" }}>LOFISTACK</span>
            <span style={{ fontSize: 18, fontWeight: 500, color: "#351367", background: "#efe9fb", padding: "6px 12px", borderRadius: 8 }}>Component Gallery</span>
          </div>
          <span style={{ marginTop: 44, fontSize: 22, fontWeight: 500, letterSpacing: 3, textTransform: "uppercase", color: "#5d5275" }}>{entry ? `${componentLabel(entry)} · ${entry.category}` : (eyebrow ?? "")}</span>
          <span style={{ marginTop: 10, fontFamily: "Bebas", fontSize: titleSize, lineHeight: 0.92, color: "#351367" }}>{heading}</span>
          <span style={{ marginTop: 22, fontSize: 27, lineHeight: 1.4, color: "#3b3150" }}>{clamp(entry?.summary ?? subtitle ?? "", thumb ? (twoLines ? 92 : 150) : 190)}</span>
          <span style={{ marginTop: "auto", fontSize: 20, color: "#5d5275" }}>Live preview · Code · Prompt · Agent log</span>
        </div>
        {thumb && (
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", width: 420, height: 236, borderRadius: 24, background: "#f6f2fd", border: "2px solid #e6e0f2", overflow: "hidden" }}>
              {thumb}
            </div>
          </div>
        )}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 12, background: "#351367" }} />
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}

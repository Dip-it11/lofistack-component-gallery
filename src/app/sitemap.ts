import type { MetadataRoute } from "next";
import { COMPONENTS } from "@/lib/registry";
import { absolute } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const latest = COMPONENTS.reduce((d, c) => (c.addedOn > d ? c.addedOn : d), "");
  return [
    { url: absolute(), lastModified: latest, changeFrequency: "weekly", priority: 1 },
    { url: absolute("components/"), lastModified: latest, changeFrequency: "weekly", priority: 0.8 },
    ...COMPONENTS.map((c) => ({ url: absolute(`components/${c.slug}/`), lastModified: c.addedOn, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}

"use client";

import { WordmarkFooter, type FooterColumn } from "@/components/wordmark-footer";

const COLUMNS: FooterColumn[] = [
  { title: "Product", links: [{ label: "Components", href: "#components" }, { label: "Templates", href: "#templates", badge: "New" }, { label: "Pricing", href: "#pricing" }, { label: "Changelog", href: "#changelog" }] },
  { title: "Resources", links: [{ label: "Docs", href: "#docs" }, { label: "Accessibility", href: "#a11y" }, { label: "Prompts library", href: "#prompts" }, { label: "GitHub", href: "https://github.com", external: true }] },
  { title: "Studio", links: [{ label: "About", href: "#about" }, { label: "Careers", href: "#careers", badge: "Hiring" }, { label: "Press kit", href: "#press" }, { label: "Contact", href: "#contact" }] },
  { title: "Community", links: [{ label: "Discord", href: "https://discord.com", external: true }, { label: "Showcase", href: "#showcase" }, { label: "90 Day Challenge", href: "#challenge" }] },
];

export function FooterDemo({ variant = "ink", fail = false }: { variant?: "ink" | "paper"; fail?: boolean }) {
  return (
    <WordmarkFooter
      variant={variant}
      columns={COLUMNS}
      brand="LOFISTACK"
      newsletter={{
        title: "Notes from the studio, once a month.",
        description: "New components, the prompts behind them and what we learned shipping them. Try already@lofistack.dev to see the error state.",
        onSubscribe: (email) =>
          new Promise<void>((resolve, reject) =>
            setTimeout(() => (fail || email.toLowerCase() === "already@lofistack.dev" ? reject(new Error("That email is already subscribed — check your inbox.")) : resolve()), 1100),
          ),
      }}
      location={{ city: "Dhaka", timezone: "Asia/Dhaka", hours: [10, 19], days: [0, 1, 2, 3, 4] }}
      socials={[
        { label: "GitHub", href: "https://github.com" },
        { label: "Discord", href: "https://discord.com" },
        { label: "LinkedIn", href: "https://linkedin.com" },
      ]}
      legal={[
        { label: "Privacy", href: "#privacy" },
        { label: "Terms", href: "#terms" },
        { label: "Cookies", href: "#cookies" },
      ]}
      copyright="Lofistack Studio"
    />
  );
}

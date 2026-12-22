import Link from "next/link";
import { asset } from "@/lib/asset";
import { componentLabel, type ComponentEntry } from "@/lib/registry";

export function ComponentCard({ entry }: { entry: ComponentEntry }) {
  return (
    <Link
      href={`/components/${entry.slug}/`}
      prefetch={false}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#cbbfe3] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:translate-y-0"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-[#f6f2fd]">
        <Thumbnail slug={entry.slug} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-xs font-semibold tracking-wide text-brand/70 uppercase">{componentLabel(entry)}</p>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-foreground group-hover:text-brand">{entry.name}</h3>
          <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">{entry.category}</span>
        </div>
        <p className="text-sm leading-relaxed text-muted">{entry.summary}</p>
        <span className="mt-auto pt-2 text-sm font-medium text-brand">
          View component <span aria-hidden className="inline-block transition group-hover:translate-x-1">→</span>
        </span>
      </div>
    </Link>
  );
}

/** Small static artwork for each component card. */
export function Thumbnail({ slug }: { slug: string }) {
  if (slug === "notification-inbox") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="226" y="16" width="30" height="30" rx="9" fill="#fff" stroke="#1d1430" strokeOpacity=".14" />
        <g className="origin-[241px_22px] transition-transform duration-500 group-hover:rotate-[14deg]">
          <path d="M235 35a6 6 0 0 1 12 0c0 5 2 6 2 6h-16s2-1 2-6M239 43a2 2 0 0 0 4 0" fill="none" stroke="#1d1430" strokeWidth="1.6" strokeLinecap="round" />
        </g>
        <circle cx="255" cy="17" r="7" fill="#351367" />
        <text x="255" y="20" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff" fontFamily="ui-sans-serif">3</text>
        <rect x="96" y="52" width="176" height="116" rx="12" fill="#fff" stroke="#1d1430" strokeOpacity=".12" />
        <path d="M96 64a12 12 0 0 1 12-12h152a12 12 0 0 1 12 12v12H96z" fill="#fbf8f1" />
        <rect x="108" y="61" width="44" height="5" rx="2.5" fill="#1d1430" opacity=".75" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            {i < 2 && <rect x="96.5" y={80 + i * 28} width="2" height="26" fill="#351367" />}
            {i < 2 && <rect x="98.5" y={80 + i * 28} width="173" height="26" fill="#351367" fillOpacity=".04" />}
            <circle cx="114" cy={93 + i * 28} r="7" fill="#fbf8f1" stroke="#1d1430" strokeOpacity=".12" />
            <rect x="127" y={88 + i * 28} width={[78, 96, 64][i]} height="4" rx="2" fill="#1d1430" opacity=".7" />
            <rect x="127" y={96 + i * 28} width="30" height="3" rx="1.5" fill="#1d1430" opacity=".25" />
            {i === 1 && <rect x="166" y="122" width="26" height="8" rx="3" fill="#351367" className="opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
          </g>
        ))}
      </svg>
    );
  }
  if (slug === "date-range-picker") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="40" y="20" width="240" height="140" rx="14" fill="#fff" stroke="#1d1430" strokeOpacity=".12" />
        <path d="M40 34a14 14 0 0 1 14-14h40v140H54a14 14 0 0 1-14-14z" fill="#fbf8f1" />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x="50" y={34 + i * 16} width={[30, 34, 28, 36, 26][i]} height="8" rx="3" fill={i === 2 ? "#351367" : "#1d1430"} opacity={i === 2 ? 1 : 0.18} />
        ))}
        {[0, 1].map((m) => (
          <g key={m}>
            <rect x={110 + m * 86} y="32" width="40" height="5" rx="2.5" fill="#1d1430" opacity=".6" />
            {Array.from({ length: 35 }, (_, k) => {
              const x = 108 + m * 86 + (k % 7) * 11;
              const y = 50 + Math.floor(k / 7) * 18;
              const idx = m * 35 + k;
              const inRange = idx >= 19 && idx <= 44;
              const edge = idx === 19 || idx === 44;
              return (
                <g key={k}>
                  {inRange && !edge && <rect x={x - 5.5} y={y - 6} width="11" height="12" fill="#351367" fillOpacity=".1" className="transition-opacity duration-500 group-hover:opacity-60" />}
                  <circle cx={x} cy={y} r={edge ? 5.5 : 1.8} fill={edge ? "#351367" : "#1d1430"} opacity={edge ? 1 : 0.35} />
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    );
  }
  if (slug === "booking-slot-picker") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="30" y="20" width="260" height="140" rx="14" fill="#fff" stroke="#1d1430" strokeOpacity=".12" />
        <path d="M30 34a14 14 0 0 1 14-14h50v140H44a14 14 0 0 1-14-14z" fill="#fbf8f1" />
        <circle cx="50" cy="40" r="8" fill="#351367" />
        <rect x="42" y="56" width="42" height="6" rx="3" fill="#1d1430" opacity=".75" />
        <rect x="42" y="68" width="30" height="4" rx="2" fill="#1d1430" opacity=".3" />
        <rect x="42" y="78" width="36" height="4" rx="2" fill="#1d1430" opacity=".3" />
        {Array.from({ length: 28 }, (_, k) => {
          const free = [2, 3, 5, 8, 9, 10, 12, 15, 16, 17, 19, 22, 23, 24].includes(k);
          return <rect key={k} x={106 + (k % 7) * 15} y={40 + Math.floor(k / 7) * 15} width="12" height="12" rx="3" fill={k === 9 ? "#351367" : free ? "#351367" : "#1d1430"} opacity={k === 9 ? 1 : free ? 0.12 : 0.05} />;
        })}
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x="222" y={38 + i * 20} width="56" height="14" rx="5" fill={i === 2 ? "#351367" : "#fff"} stroke="#351367" strokeOpacity={i === 2 ? 1 : 0.35} className={i === 2 ? "transition-transform duration-500 group-hover:translate-x-1" : ""} />
        ))}
      </svg>
    );
  }
  if (slug === "kanban-board") {
    const cols = [3, 2, 2];
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="20" y="16" width="280" height="148" rx="14" fill="#fbf8f1" stroke="#1d1430" strokeOpacity=".1" />
        {cols.map((n, c) => (
          <g key={c}>
            <rect x={30 + c * 90} y="26" width="80" height="128" rx="9" fill="#1d1430" fillOpacity=".03" />
            <circle cx={40 + c * 90} cy="36" r="3" fill={["#6366f1", "#f59e0b", "#10b981"][c]} />
            <rect x={47 + c * 90} y="34" width="30" height="4" rx="2" fill="#1d1430" opacity=".6" />
            {Array.from({ length: n }, (_, i) => (
              <g key={i} className={c === 0 && i === 1 ? "transition-transform duration-500 group-hover:translate-x-[90px] group-hover:rotate-2" : ""}>
                <rect x={35 + c * 90} y={46 + i * 34} width="70" height="28" rx="6" fill="#fff" stroke="#1d1430" strokeOpacity=".1" />
                <rect x={41 + c * 90} y={52 + i * 34} width="18" height="4" rx="2" fill={["#7c3aed", "#2563eb", "#0d9488"][(c + i) % 3]} opacity=".35" />
                <rect x={41 + c * 90} y={60 + i * 34} width={[46, 38, 52][(c + i) % 3]} height="4" rx="2" fill="#1d1430" opacity=".6" />
                <circle cx={98 + c * 90} cy={66 + i * 34} r="3.5" fill="#351367" opacity=".7" />
              </g>
            ))}
          </g>
        ))}
        <rect x="125" y="114" width="70" height="28" rx="6" fill="none" stroke="#351367" strokeOpacity=".35" strokeDasharray="4 3" className="opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
      </svg>
    );
  }
  if (slug === "multi-select") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="50" y="30" width="220" height="30" rx="9" fill="#fff" stroke="#351367" strokeOpacity=".6" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={57 + i * 52} y="37" width="46" height="16" rx="5" fill="#fbf8f1" stroke="#1d1430" strokeOpacity=".12" />
            <rect x={62 + i * 52} y="43" width="26" height="4" rx="2" fill="#1d1430" opacity=".6" />
            <path d={`M${93 + i * 52} 42l4 4m0-4l-4 4`} stroke="#1d1430" strokeOpacity=".4" strokeWidth="1.2" />
          </g>
        ))}
        <rect x="216" y="41" width="1.5" height="10" fill="#351367" className="animate-pulse" />
        <rect x="50" y="66" width="220" height="96" rx="10" fill="#fff" stroke="#1d1430" strokeOpacity=".1" />
        <rect x="60" y="74" width="34" height="3" rx="1.5" fill="#1d1430" opacity=".35" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            {i === 1 && <rect x="55" y={83 + i * 19} width="210" height="17" rx="5" fill="#351367" fillOpacity=".06" />}
            <rect x="62" y={87 + i * 19} width="9" height="9" rx="2.5" fill={i < 2 ? "#351367" : "#fff"} stroke="#351367" strokeOpacity={i < 2 ? 1 : 0.3} className={i === 2 ? "transition-colors duration-500 group-hover:fill-[#351367]" : ""} />
            <rect x="78" y={89 + i * 19} width={[54, 40, 62, 46][i]} height="4" rx="2" fill="#1d1430" opacity=".6" />
          </g>
        ))}
      </svg>
    );
  }
  if (slug === "testimonial-wall") {
    const cards = [
      [32, 20, 70],
      [112, 20, 50],
      [192, 20, 84],
      [32, 98, 62],
      [112, 78, 86],
      [192, 112, 50],
    ];
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        {cards.map(([x, y, h], i) => (
          <g key={i} className={i === 4 ? "transition-transform duration-500 group-hover:-translate-y-1" : ""}>
            <rect x={x} y={y} width="72" height={h} rx="8" fill="#fff" stroke="#1d1430" strokeOpacity=".1" />
            {[0, 1, 2, 3, 4].map((s) => (
              <circle key={s} cx={x + 9 + s * 6} cy={y + 10} r="2.2" fill="#f59e0b" opacity={s < (i === 5 ? 4 : 5) ? 1 : 0.25} />
            ))}
            {Array.from({ length: Math.max(1, Math.floor((h - 34) / 9)) }, (_, l) => (
              <rect key={l} x={x + 7} y={y + 19 + l * 9} width={l % 2 ? 46 : 58} height="3.5" rx="1.75" fill="#1d1430" opacity=".4" />
            ))}
            <circle cx={x + 11} cy={y + h - 10} r="4" fill="#351367" opacity=".15" />
            <rect x={x + 19} y={y + h - 12} width="28" height="3.5" rx="1.75" fill="#1d1430" opacity=".7" />
          </g>
        ))}
      </svg>
    );
  }
  if (slug === "data-table") {
    const rows = [
      ["#059669", 0.12, 52],
      ["#d97706", 0.14, 40],
      ["#e11d48", 0.12, 46],
      ["#059669", 0.12, 34],
      ["#059669", 0.12, 44],
    ] as const;
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="24" y="18" width="272" height="148" rx="14" fill="#fbf8f1" stroke="#1d1430" strokeOpacity=".1" />
        <rect x="36" y="28" width="118" height="12" rx="4" fill="#fff" stroke="#1d1430" strokeOpacity=".12" />
        <rect x="160" y="28" width="34" height="12" rx="4" fill="#351367" fillOpacity=".08" stroke="#351367" strokeOpacity=".4" />
        <rect x="246" y="28" width="38" height="12" rx="4" fill="#fff" stroke="#1d1430" strokeOpacity=".12" />
        <rect x="36" y="48" width="248" height="110" rx="9" fill="#fff" stroke="#1d1430" strokeOpacity=".1" />
        {[0, 1, 2, 3].map((c) => (
          <rect key={c} x={[60, 104, 176, 246][c]} y="57" width={[22, 30, 18, 26][c]} height="3" rx="1.5" fill={c === 3 ? "#351367" : "#1d1430"} opacity={c === 3 ? 0.8 : 0.35} />
        ))}
        {rows.map(([color, , w], i) => (
          <g key={i} className={i === 1 || i === 2 ? "transition-opacity duration-500 group-hover:opacity-100" : ""}>
            <line x1="36" x2="284" y1={66 + i * 18} y2={66 + i * 18} stroke="#1d1430" strokeOpacity=".07" />
            {(i === 1 || i === 2) && <rect x="36.5" y={66.5 + i * 18} width="247" height="17" fill="#351367" fillOpacity=".05" className="opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
            <rect x="45" y={71 + i * 18} width="8" height="8" rx="2" fill={i === 1 || i === 2 ? "#351367" : "#fff"} stroke="#1d1430" strokeOpacity=".25" className={i === 1 || i === 2 ? "fill-white transition-colors duration-500 group-hover:fill-[#351367]" : ""} />
            <rect x="60" y={73 + i * 18} width="30" height="4" rx="2" fill="#1d1430" opacity=".7" />
            <rect x="104" y={73 + i * 18} width={w} height="4" rx="2" fill="#1d1430" opacity=".35" />
            <rect x="174" y={71 + i * 18} width="24" height="8" rx="4" fill={color} opacity=".18" />
            <rect x={284 - 12 - 26} y={73 + i * 18} width="26" height="4" rx="2" fill="#1d1430" opacity=".6" />
          </g>
        ))}
      </svg>
    );
  }
  if (slug === "file-uploader") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="56" y="14" width="208" height="152" rx="14" fill="#fff" stroke="#1d1430" strokeOpacity=".1" />
        <rect x="68" y="26" width="184" height="54" rx="10" fill="#fbf8f1" stroke="#1d1430" strokeOpacity=".25" strokeDasharray="4 3" className="transition-colors duration-500 group-hover:stroke-[#351367]" />
        <circle cx="160" cy="46" r="10" fill="#fff" stroke="#1d1430" strokeOpacity=".12" className="transition-transform duration-500 group-hover:-translate-y-1" />
        <path d="M160 51v-9M156 45.5l4-4 4 4" fill="none" stroke="#351367" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-500 group-hover:-translate-y-1" />
        <rect x="128" y="64" width="64" height="4" rx="2" fill="#1d1430" opacity=".35" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x="68" y={90 + i * 24} width="18" height="18" rx="4" fill={["#c98a5c", "#5b8ad1", "#fbf8f1"][i]} stroke="#1d1430" strokeOpacity=".1" />
            {i === 2 && <text x="70.5" y={102 + i * 24} fontSize="5.5" fontWeight="700" fill="#c2410c" fontFamily="ui-monospace, monospace">PDF</text>}
            <rect x="94" y={92 + i * 24} width={[58, 70, 50][i]} height="4" rx="2" fill="#1d1430" opacity=".7" />
            <rect x="94" y={100 + i * 24} width="150" height="3" rx="1.5" fill="#1d1430" opacity=".08" />
            <rect x="94" y={100 + i * 24} width={i === 1 ? 70 : 150} height="3" rx="1.5" fill={i === 1 ? "#351367" : "#059669"} opacity={i === 1 ? 1 : 0.55} className={i === 1 ? "origin-[94px_0] transition-transform duration-700 group-hover:scale-x-[2.14]" : ""} />
          </g>
        ))}
      </svg>
    );
  }
  if (slug === "command-palette") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="0" y="0" width="320" height="180" fill="#140a24" opacity=".06" />
        <rect x="56" y="22" width="208" height="140" rx="12" fill="#fff" stroke="#1d1430" strokeOpacity=".12" />
        <circle cx="72" cy="40" r="4.5" fill="none" stroke="#1d1430" strokeOpacity=".45" strokeWidth="1.4" />
        <line x1="75" y1="43" x2="78" y2="46" stroke="#1d1430" strokeOpacity=".45" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="86" y="37" width="40" height="6" rx="3" fill="#1d1430" opacity=".75" />
        <rect x="126" y="34" width="1.5" height="12" fill="#351367" className="animate-pulse" />
        <rect x="232" y="34" width="22" height="12" rx="3" fill="#fff" stroke="#1d1430" strokeOpacity=".2" />
        <line x1="56" x2="264" y1="56" y2="56" stroke="#1d1430" strokeOpacity=".1" />
        <rect x="68" y="64" width="26" height="3" rx="1.5" fill="#1d1430" opacity=".3" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} className={i === 0 ? "" : "transition-opacity duration-500 group-hover:opacity-60"}>
            {i === 0 && <rect x="62" y={74} width="196" height="20" rx="6" fill="#351367" fillOpacity=".08" />}
            {i === 0 && <rect x="62" y={78} width="2" height="12" rx="1" fill="#351367" />}
            <rect x="70" y={78 + i * 20} width="12" height="12" rx="3" fill="#fbf8f1" stroke="#1d1430" strokeOpacity=".15" />
            <rect x="90" y={80 + i * 20} width={[46, 60, 38, 52][i]} height="4" rx="2" fill={i === 0 ? "#351367" : "#1d1430"} opacity={i === 0 ? 0.9 : 0.55} />
            <rect x="90" y={87 + i * 20} width={[70, 54, 64, 40][i]} height="3" rx="1.5" fill="#1d1430" opacity=".2" />
          </g>
        ))}
        <path d="M56 150h208v0a12 12 0 0 1-12 12H68a12 12 0 0 1-12-12z" fill="#fbf8f1" />
        <text x="232" y="43.5" fontSize="7" fontWeight="600" fill="#1d1430" opacity=".6" fontFamily="ui-monospace, monospace">⌘K</text>
      </svg>
    );
  }
  if (slug === "wordmark-footer") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="wfg" x1="0" x2="1">
            <stop offset="0" stopColor="#ffb347" />
            <stop offset=".4" stopColor="#f08a7e" />
            <stop offset=".75" stopColor="#c9a7ff" />
            <stop offset="1" stopColor="#f5efe2" />
          </linearGradient>
          <radialGradient id="wfm" cx=".4" cy=".55" r=".45">
            <stop offset="0" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="wfmask">
            <rect width="320" height="180" fill="url(#wfm)" className="origin-center transition-transform duration-700 group-hover:translate-x-12" />
          </mask>
        </defs>
        <rect x="20" y="20" width="280" height="140" rx="14" fill="#120720" />
        {[0, 1, 2, 3].map((c) => (
          <g key={c}>
            <rect x={38 + c * 66} y="38" width="22" height="3" rx="1.5" fill="#f5efe2" opacity=".35" />
            {[0, 1, 2].map((r) => (
              <rect key={r} x={38 + c * 66} y={50 + r * 9} width={[34, 26, 30][(c + r) % 3]} height="3" rx="1.5" fill="#f5efe2" opacity=".6" />
            ))}
          </g>
        ))}
        <text x="34" y="132" fontSize="50" fontWeight="700" letterSpacing="-1" fill="none" stroke="#f5efe2" strokeOpacity=".16" fontFamily="Impact, 'Arial Narrow', sans-serif" textLength="252" lengthAdjust="spacingAndGlyphs">LOFISTACK</text>
        <text x="34" y="132" fontSize="50" fontWeight="700" letterSpacing="-1" fill="url(#wfg)" mask="url(#wfmask)" fontFamily="Impact, 'Arial Narrow', sans-serif" textLength="252" lengthAdjust="spacingAndGlyphs">LOFISTACK</text>
        <line x1="34" x2="286" y1="142" y2="142" stroke="#f5efe2" strokeOpacity=".12" />
        <circle cx="200" cy="150" r="2" fill="#34d399" />
        <rect x="206" y="148.5" width="40" height="3" rx="1.5" fill="#f5efe2" opacity=".4" />
        <rect x="34" y="148.5" width="36" height="3" rx="1.5" fill="#f5efe2" opacity=".3" />
      </svg>
    );
  }
  if (slug === "rolling-stats-band") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="24" y="34" width="272" height="112" rx="14" fill="#fbf8f1" stroke="#1d1430" strokeOpacity=".12" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            {i > 0 && <line x1={24 + i * 90.6} x2={24 + i * 90.6} y1="34" y2="146" stroke="#1d1430" strokeOpacity=".12" />}
            <rect x={38 + i * 90.6} y="50" width="34" height="4" rx="2" fill="#1d1430" opacity=".35" />
            <g className="transition-transform duration-700 group-hover:-translate-y-1">
              <text x={36 + i * 90.6} y="96" fontSize="30" fontWeight="300" fill="#1d1430" letterSpacing="-1.5" fontFamily="ui-sans-serif, system-ui">
                {["48K", "1,286", "182"][i]}
              </text>
            </g>
            <rect x={38 + i * 90.6} y="106" width="26" height="9" rx="4.5" fill="#059669" opacity=".15" />
            <path d={`M${38 + i * 90.6} 136 l12 -3 l12 2 l12 -6 l12 -2 l12 -7 l8 -4`} fill="none" stroke="#351367" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
      </svg>
    );
  }
  if (slug === "onboarding-flow") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="30" y="24" width="260" height="132" rx="14" fill="#fff" stroke="#1d1430" strokeOpacity=".12" />
        <path d="M30 38a14 14 0 0 1 14-14h50v132H44a14 14 0 0 1-14-14Z" fill="#fbf8f1" />
        <line x1="49" x2="49" y1="44" y2="130" stroke="#1d1430" strokeOpacity=".15" />
        <line x1="49" x2="49" y1="44" y2="88" stroke="#351367" strokeWidth="1.5" className="origin-[49px_44px] transition-transform duration-700 group-hover:scale-y-[1.5]" />
        {[44, 66, 88, 110, 130].map((y, i) => (
          <g key={y}>
            <circle cx="49" cy={y} r="6" fill={i < 2 ? "#fbf8f1" : i === 2 ? "#351367" : "#fbf8f1"} stroke={i <= 2 ? "#351367" : "#1d1430"} strokeOpacity={i <= 2 ? 1 : 0.2} />
            <rect x="60" y={y - 2} width="24" height="4" rx="2" fill="#1d1430" opacity={i === 2 ? 0.7 : 0.25} />
          </g>
        ))}
        <rect x="110" y="40" width="110" height="8" rx="3" fill="#1d1430" opacity=".8" />
        {[0, 1].map((r) =>
          [0, 1].map((c) => (
            <rect key={`${r}${c}`} x={110 + c * 82} y={60 + r * 30} width="74" height="24" rx="6" fill={r === 0 && c === 1 ? "#351367" : "#fff"} fillOpacity={r === 0 && c === 1 ? 0.08 : 1} stroke={r === 0 && c === 1 ? "#351367" : "#1d1430"} strokeOpacity={r === 0 && c === 1 ? 1 : 0.15} />
          )),
        )}
        <rect x="216" y="126" width="58" height="18" rx="6" fill="#351367" />
      </svg>
    );
  }
  if (slug === "light-table-slide-sorter") {
    const tiles = [
      ["#351367", "#f08a7e"],
      ["#0d1b3d", "#5a3f8a"],
      ["#f4a26b", "#2b5d7a"],
      ["#123a3a", "#7fb5a0"],
      ["#f28c6a", "#5a2440"],
      ["#241047", "#8b4c8f"],
    ];
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="40" y="18" width="240" height="146" rx="10" fill="#3a3542" />
        <rect x="48" y="26" width="224" height="130" rx="4" fill="#fffaf0" />
        {tiles.map(([a, b], i) => {
          const x = 58 + (i % 3) * 70;
          const y = 34 + Math.floor(i / 3) * 60;
          const lifted = i === 1;
          return (
            <g key={i} className={lifted ? "origin-[127px_60px] transition-transform duration-500 group-hover:translate-x-[30px] group-hover:translate-y-[10px] group-hover:-rotate-6" : undefined}>
              <rect x={x} y={y} width="62" height="52" rx="5" fill="#f4f0e6" stroke="#000" strokeOpacity=".08" />
              <rect x={x + 7} y={y + 11} width="48" height="32" rx="2" fill={a} />
              <rect x={x + 7} y={y + 31} width="48" height="12" fill={b} />
              <text x={x + 5} y={y + 8} fontSize="5" fontWeight="700" fill="#2b2238" fontFamily="ui-monospace, monospace">0{i + 1}</text>
            </g>
          );
        })}
        <circle cx="250" cy="140" r="20" fill="#fff" fillOpacity=".25" stroke="#1d1a22" strokeWidth="5" />
      </svg>
    );
  }
  if (slug === "kaleidoscope-avatar-generator") {
    const petals = Array.from({ length: 10 }, (_, i) => i * 36);
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <circle cx="160" cy="90" r="74" fill="#c99a4f" />
        <circle cx="160" cy="90" r="74" fill="none" stroke="#f3d9a4" strokeWidth="6" strokeDasharray="2 3" />
        <circle cx="160" cy="90" r="64" fill="#1a1024" />
        <g className="origin-[160px_90px] transition-transform duration-700 group-hover:rotate-[72deg]">
          <circle cx="160" cy="90" r="58" fill="#3a1a6e" />
          {petals.map((a) => (
            <g key={a} transform={`rotate(${a} 160 90)`}>
              <ellipse cx="160" cy="58" rx="7" ry="18" fill="#f08a7e" opacity=".85" />
              <circle cx="160" cy="40" r="5" fill="#ffb347" />
              <path d="M160 76 l6 9 h-12 Z" fill="#c9a7ff" />
            </g>
          ))}
          <circle cx="160" cy="90" r="9" fill="#fdf8ee" />
        </g>
        <circle cx="140" cy="68" r="22" fill="#fff" opacity=".12" />
      </svg>
    );
  }
  if (slug === "answering-machine-recorder") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="70" y="22" width="180" height="140" rx="18" fill="#3b1f66" />
        <rect x="84" y="34" width="152" height="58" rx="10" fill="#130a1d" />
        {[120, 200].map((cx, i) => (
          <g key={cx}>
            <circle cx={cx} cy="63" r={i ? 14 : 22} fill="#3a2418" />
            <g className="transition-transform duration-700 group-hover:rotate-180" style={{ transformOrigin: `${cx}px 63px` }}>
              <circle cx={cx} cy="63" r="8" fill="#e9e2f5" />
              {[30, 150, 270].map((a) => (
                <circle key={a} cx={cx + 4.5 * Math.cos((a * Math.PI) / 180)} cy={63 + 4.5 * Math.sin((a * Math.PI) / 180)} r="1.8" fill="#2a1c3a" />
              ))}
            </g>
          </g>
        ))}
        <rect x="84" y="100" width="152" height="24" rx="5" fill="#1a0d0a" />
        <text x="92" y="118" fontSize="15" fontWeight="800" fill="#ff4d3d" fontFamily="ui-monospace, monospace">02</text>
        <text x="122" y="116" fontSize="8" fontWeight="700" fill="#ffb347" letterSpacing="1" fontFamily="ui-monospace, monospace">● REC 00:12</text>
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={196 + i * 6} y={118 - (5 + i * 2)} width="4" height={5 + i * 2} rx="1" fill={i > 3 ? "#ff4d3d" : "#4ade80"} opacity={i < 4 ? 1 : 0.35} />
        ))}
        {["#efe7d8", "#efe7d8", "#efe7d8", "#ff4d3d"].map((c, i) => (
          <rect key={i} x={86 + i * 38} y="132" width="32" height="20" rx="5" fill={c} />
        ))}
      </svg>
    );
  }
  if (slug === "rolodex-team-directory") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        {[4, 3, 2, 1].map((k) => (
          <g key={k} transform={`translate(0 ${-k * 9})`} opacity={1 - k * 0.12}>
            <rect x={96 + k * 4} y="62" width={128 - k * 8} height="76" rx="3" fill="#ece5d6" />
            <rect x={110 + k * 14} y="55" width="16" height="8" rx="2" fill="#fdf8ee" />
          </g>
        ))}
        <g className="origin-[160px_160px] transition-transform duration-500 group-hover:[transform:rotateX(25deg)]">
          <rect x="96" y="62" width="128" height="76" rx="3" fill="#fdf8ee" stroke="#000" strokeOpacity=".1" />
          <rect x="104" y="54" width="18" height="9" rx="2" fill="#ffb347" />
          <rect x="106" y="74" width="26" height="26" rx="2" fill="#7c3aed" transform="rotate(-4 119 87)" />
          <text x="119" y="91" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff" fontFamily="ui-monospace, monospace">AO</text>
          <rect x="140" y="76" width="60" height="6" rx="2" fill="#2b2238" opacity=".75" />
          <rect x="140" y="88" width="44" height="4" rx="2" fill="#2b2238" opacity=".4" />
          <rect x="140" y="98" width="30" height="6" rx="1" fill="none" stroke="#2b2238" strokeOpacity=".4" />
        </g>
        <rect x="84" y="140" width="152" height="5" rx="2.5" fill="#b9b3c6" />
        <circle cx="80" cy="142" r="8" fill="#351367" />
        <circle cx="240" cy="142" r="8" fill="#351367" />
        <rect x="90" y="148" width="140" height="22" rx="8" fill="#351367" />
        <rect x="140" y="153" width="40" height="11" rx="2" fill="#d9b26f" />
      </svg>
    );
  }
  if (slug === "receipt-printer-toasts") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <g className="transition-transform duration-500 group-hover:-translate-y-3">
          <path d="M112 30 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 V150 H112 Z" fill="#fbf8f1" stroke="#e7dcc7" />
          <text x="120" y="44" fontSize="7" fontWeight="700" letterSpacing="1.2" fill="#2a2236" fontFamily="ui-monospace, monospace">LOFISTACK</text>
          <text x="210" y="44" fontSize="6" textAnchor="end" fill="#2a2236" opacity=".6" fontFamily="ui-monospace, monospace">#0042</text>
          <line x1="120" x2="210" y1="50" y2="50" stroke="#2a2236" strokeOpacity=".35" strokeDasharray="3 2" />
          <circle cx="125" cy="61" r="5" fill="#1f8a4c" />
          <text x="135" y="64" fontSize="8" fontWeight="800" fill="#2a2236" fontFamily="ui-monospace, monospace">PAYMENT OK</text>
          {[76, 86, 96].map((y, i) => (
            <g key={y}>
              <rect x="120" y={y - 5} width={i === 2 ? 22 : 34} height="4" rx="1" fill="#2a2236" opacity=".45" />
              <line x1={i === 2 ? 146 : 158} x2="190" y1={y - 2} y2={y - 2} stroke="#2a2236" strokeOpacity=".35" strokeDasharray="1 2" />
              <rect x="192" y={y - 5} width="18" height="4" rx="1" fill="#2a2236" opacity=".7" />
            </g>
          ))}
          <g transform="rotate(-14 188 118)">
            <rect x="166" y="108" width="44" height="18" rx="3" fill="none" stroke="#1f8a4c" strokeWidth="2.5" />
            <text x="188" y="121.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1f8a4c" letterSpacing="1">DONE</text>
          </g>
        </g>
        <rect x="92" y="142" width="136" height="30" rx="9" fill="#351367" />
        <rect x="100" y="146" width="120" height="4" rx="2" fill="#0b0414" />
        <circle cx="106" cy="161" r="3" fill="#34d399" />
        <rect x="114" y="159" width="38" height="4" rx="2" fill="#fff" opacity=".7" />
      </svg>
    );
  }
  if (slug === "filing-cabinet-faq") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="96" y="10" width="128" height="164" rx="8" fill="#3d2d5c" />
        <rect x="104" y="16" width="40" height="10" rx="2" fill="#d9b26f" />
        {[34, 116, 146].map((y, i) => (
          <g key={y}>
            <rect x="102" y={y} width="116" height="24" rx="3" fill="#4d3b70" stroke="#000" strokeOpacity=".3" />
            <rect x="108" y={y + 5} width="70" height="14" rx="2" fill="#d9b26f" />
            <rect x="110" y={y + 7} width="66" height="10" rx="1" fill="#fdf8ee" />
            <rect x="113" y={y + 10} width={[44, 52, 38][i]} height="3" rx="1" fill="#2b2238" opacity=".5" />
            <rect x="188" y={y + 10} width="22" height="5" rx="2.5" fill="#d9b26f" />
          </g>
        ))}
        <g className="transition-transform duration-500 group-hover:translate-y-1">
          <rect x="106" y="62" width="108" height="50" fill="#140c1f" />
          <rect x="116" y="70" width="20" height="6" rx="1.5" fill="#ecd39c" />
          <rect x="112" y="75" width="96" height="37" rx="2" fill="#ecd39c" />
          {[84, 92, 100].map((y, i) => (
            <rect key={y} x="118" y={y} width={[80, 70, 50][i]} height="3" rx="1" fill="#2b2238" opacity=".45" />
          ))}
          <rect x="102" y="88" width="116" height="24" rx="3" fill="#4d3b70" stroke="#000" strokeOpacity=".3" />
          <rect x="108" y="93" width="70" height="14" rx="2" fill="#d9b26f" />
          <rect x="110" y="95" width="66" height="10" rx="1" fill="#fdf8ee" />
          <rect x="113" y="98" width="48" height="3" rx="1" fill="#2b2238" opacity=".5" />
          <rect x="188" y="98" width="22" height="5" rx="2.5" fill="#d9b26f" />
        </g>
      </svg>
    );
  }
  if (slug === "elevator-panel-navbar") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <rect x="24" y="34" width="272" height="52" rx="10" fill="#24103f" stroke="#d9b26f" strokeWidth="2" />
        {[
          [30, 40],
          [290, 40],
          [30, 80],
          [290, 80],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="#d9b26f" opacity=".7" />
        ))}
        <path d="M40 76 A22 22 0 0 1 84 76 Z" fill="#170828" stroke="#d9b26f" strokeWidth="1.5" />
        <line x1="62" y1="76" x2="78" y2="66" stroke="#ffb347" strokeWidth="2" strokeLinecap="round" className="origin-[62px_76px] transition-transform duration-500 group-hover:rotate-[40deg]" />
        <circle cx="62" cy="76" r="2.5" fill="#d9b26f" />
        <path d="M94 54 l5 -7 l5 7 Z" fill="#ffb347" />
        <path d="M94 66 l5 7 l5 -7 Z" fill="#5a4570" />
        {["L", "1", "2", "3", "4"].map((b, i) => (
          <g key={b}>
            <circle cx={140 + i * 34} cy="56" r="11" fill={i === 2 ? "#ffb347" : "#d9b26f"} stroke="#24103f" strokeWidth="2" opacity={i === 2 ? 1 : 0.85} />
            <text x={140 + i * 34} y="60" textAnchor="middle" fontSize="10" fontWeight="800" fill="#24103f" fontFamily="ui-sans-serif, system-ui">
              {b}
            </text>
            <rect x={130 + i * 34} y="72" width="20" height="3" rx="1.5" fill="#f3e6ff" opacity=".35" />
          </g>
        ))}
        <g>
          <rect x="92" y="98" width="136" height="70" fill="#e9ddfb" />
          <rect x="92" y="98" width="68" height="70" fill="#a9a6b2" className="transition-transform duration-500 group-hover:-translate-x-[60px]" />
          <rect x="160" y="98" width="68" height="70" fill="#8d8a96" className="transition-transform duration-500 group-hover:translate-x-[60px]" />
          <rect x="92" y="98" width="136" height="70" fill="none" stroke="#d9b26f" strokeWidth="2" />
        </g>
      </svg>
    );
  }
  if (slug === "film-projector-lightbox") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="thumb-beam" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#ffd89a" stopOpacity=".8" />
            <stop offset="1" stopColor="#ffd89a" stopOpacity=".05" />
          </linearGradient>
          <linearGradient id="thumb-screen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#351367" />
            <stop offset="1" stopColor="#f08a7e" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="#120a1c" />
        <path d="M70 128 L150 24 L290 24 L290 128 Z" fill="url(#thumb-beam)" className="opacity-60 transition-opacity duration-500 group-hover:opacity-100" />
        <rect x="150" y="24" width="140" height="104" fill="#16110c" />
        <rect x="160" y="32" width="120" height="88" fill="url(#thumb-screen)" />
        <circle cx="240" cy="84" r="14" fill="#ffd27a" />
        <path d="M160 96 L188 78 L210 92 L236 72 L280 98 L280 120 L160 120 Z" fill="#2a0f45" />
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x="152" y={30 + i * 12} width="5" height="6" rx="1" fill="#f0e6d2" opacity=".8" />
        ))}
        {[44, 84].map((cx) => (
          <g key={cx} className="transition-transform duration-700 group-hover:rotate-180" style={{ transformOrigin: `${cx}px 98px` }}>
            <circle cx={cx} cy="98" r="18" fill="#2a2430" stroke="#8d8799" strokeWidth="2" />
            {[0, 120, 240].map((a) => (
              <circle key={a} cx={cx + 9 * Math.cos((a * Math.PI) / 180)} cy={98 + 9 * Math.sin((a * Math.PI) / 180)} r="4.5" fill="#0e0b12" />
            ))}
          </g>
        ))}
        <rect x="30" y="116" width="76" height="30" rx="6" fill="#3a3342" />
        <rect x="104" y="122" width="10" height="16" rx="2" fill="#2a2430" />
        <circle cx="115" cy="130" r="4" fill="#ffd89a" />
      </svg>
    );
  }
  if (slug === "radio-tuner-pricing") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="thumb-dial" cx="55%" cy="110%" r="90%">
            <stop offset="0" stopColor="#ffb347" />
            <stop offset="0.6" stopColor="#5a3412" />
            <stop offset="1" stopColor="#140903" />
          </radialGradient>
        </defs>
        <rect x="108" y="22" width="104" height="10" rx="5" fill="none" stroke="#d9b26f" strokeWidth="4" />
        <rect x="52" y="30" width="216" height="126" rx="18" fill="#351367" />
        <rect x="60" y="38" width="200" height="110" rx="13" fill="#1d0838" />
        <rect x="70" y="48" width="36" height="90" rx="8" fill="#2a1048" stroke="#d9b26f" strokeOpacity=".6" strokeWidth="2" />
        <rect x="114" y="48" width="96" height="34" rx="6" fill="url(#thumb-dial)" stroke="#d9b26f" strokeWidth="1.5" />
        {Array.from({ length: 15 }, (_, i) => (
          <line key={i} x1={120 + i * 6} x2={120 + i * 6} y1={i % 4 === 0 ? 66 : 70} y2="74" stroke="#ffe7c2" strokeOpacity=".6" />
        ))}
        <line x1="166" x2="166" y1="51" y2="79" stroke="#ff5a4e" strokeWidth="2.5" className="transition-transform duration-500 group-hover:translate-x-[24px]" />
        <rect x="114" y="88" width="96" height="50" rx="6" fill="#0f0619" />
        <text x="122" y="108" fill="#fff" fontSize="12" fontWeight="700" fontFamily="ui-sans-serif, system-ui">Pro</text>
        <text x="122" y="128" fill="#ffb347" fontSize="16" fontWeight="800" fontFamily="ui-sans-serif, system-ui">$12</text>
        <circle cx="236" cy="78" r="18" fill="#d9b26f" />
        <circle cx="236" cy="78" r="13" fill="#4a2380" />
        <line x1="236" y1="78" x2="236" y2="67" stroke="#ffb347" strokeWidth="3" strokeLinecap="round" className="origin-[236px_78px] transition-transform duration-500 group-hover:rotate-[70deg]" />
        <rect x="222" y="106" width="28" height="10" rx="3" fill="#ffb347" />
        <rect x="222" y="122" width="28" height="10" rx="5" fill="#d9b26f" opacity=".6" />
      </svg>
    );
  }
  if (slug === "typewriter-contact-form") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <g className="transition-transform duration-500 group-hover:-translate-y-2">
          <rect x="102" y="14" width="116" height="104" rx="2" fill="#fdf8ee" stroke="#e7dcc7" />
          <text x="112" y="34" fontSize="9" fill="#1f1a2e" style={{ fontFamily: "var(--font-typewriter), Courier New, monospace" }}>
            Dear Lofistack,
          </text>
          {[50, 64, 78].map((y, i) => (
            <line key={y} x1="112" x2={i === 2 ? 180 : 206} y1={y} y2={y} stroke="#1f1a2e" strokeOpacity=".25" strokeDasharray="2 3" />
          ))}
          <text x="112" y="62" fontSize="8" fill="#1f1a2e" style={{ fontFamily: "var(--font-typewriter), Courier New, monospace" }}>
            Hello there!
          </text>
          <g transform="rotate(-8 186 72)">
            <rect x="160" y="64" width="50" height="14" rx="2" fill="none" stroke="#c8322b" strokeWidth="1.6" />
            <text x="185" y="74" textAnchor="middle" fontSize="7" fontWeight="700" fill="#c8322b" letterSpacing="1">REQUIRED</text>
          </g>
        </g>
        <rect x="84" y="96" width="152" height="12" rx="6" fill="#1a1420" />
        <circle cx="84" cy="102" r="8" fill="#cfcad8" />
        <circle cx="236" cy="102" r="8" fill="#cfcad8" />
        <path d="M66 110 H254 Q262 110 262 120 V156 Q262 166 250 166 H70 Q58 166 58 156 V120 Q58 110 66 110 Z" fill="#351367" />
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={`a${i}`} cx={98 + i * 15} cy="126" r="5" fill="#f4ecd8" />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <circle key={`b${i}`} cx={105 + i * 15} cy="140" r="5" fill="#f4ecd8" />
        ))}
        <rect x="98" y="150" width="88" height="7" rx="3.5" fill="#f4ecd8" />
        <rect x="194" y="148" width="50" height="11" rx="4" fill="#c8322b" />
      </svg>
    );
  }
  if (slug === "vinyl-player-card") {
    return (
      <svg aria-hidden viewBox="0 0 320 180" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="thumb-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#351367" />
            <stop offset="1" stopColor="#c86b98" />
          </linearGradient>
          <clipPath id="thumb-sleeve">
            <rect x="72" y="30" width="120" height="120" rx="4" />
          </clipPath>
        </defs>
        <g className="origin-[132px_90px] transition-transform duration-500 group-hover:translate-x-[34px]">
          <circle cx="166" cy="90" r="56" fill="#0d0a13" />
          {[22, 30, 38, 46].map((r) => (
            <circle key={r} cx="166" cy="90" r={r} fill="none" stroke="#fff" strokeOpacity="0.08" />
          ))}
          <circle cx="166" cy="90" r="18" fill="#ffc37a" />
          <circle cx="166" cy="90" r="2.5" fill="#f6f2fd" />
        </g>
        <g clipPath="url(#thumb-sleeve)">
          <rect x="72" y="30" width="120" height="120" fill="url(#thumb-sky)" />
          <circle cx="132" cy="104" r="28" fill="#ffc37a" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x="72" y={104 + i * 6} width="120" height={1.5 + i * 0.6} fill="#9a5287" />
          ))}
          <path d="M72 126 C92 118 108 124 124 125 C142 127 156 116 192 118 L192 150 L72 150 Z" fill="#1f0a3d" />
          <text x="82" y="48" fill="#fff" fontSize="11" letterSpacing="0.8" style={{ fontFamily: "var(--font-display), Impact, sans-serif" }}>
            MIDNIGHT COMMIT
          </text>
        </g>
        <rect x="72" y="30" width="120" height="120" rx="4" fill="none" stroke="#000" strokeOpacity="0.08" />
      </svg>
    );
  }
  return (
    <div className="absolute inset-0 flex items-end justify-center gap-[2%] px-[8%] pb-[17%]">
      <span aria-hidden className="font-display text-[clamp(2.4rem,7.5vw,4.25rem)] leading-[0.72] tracking-[0.06em] text-brand">
        LOFISTACK
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={asset("/thumbs/cat-reveal-hero-sitter.webp")}
        alt=""
        width={380}
        height={432}
        className="h-[calc(clamp(2.4rem,7.5vw,4.25rem)*0.8)] w-auto origin-bottom transition-transform duration-500 group-hover:-rotate-3"
      />
    </div>
  );
}

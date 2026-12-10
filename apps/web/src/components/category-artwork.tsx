import React from "react";

type Theme = {
  from: string;
  to: string;
  accent: string;
  glyph: string;
};

const CATEGORY_THEMES: Record<string, Theme> = {
  "home-cleaning": { from: "#ecfeff", to: "#e0f2fe", accent: "#0284c7", glyph: "sparkles" },
  "plumbing-services": { from: "#eff6ff", to: "#dbeafe", accent: "#2563eb", glyph: "droplet" },
  "electrical-services": { from: "#fefce8", to: "#fef3c7", accent: "#d97706", glyph: "bolt" },
  ac: { from: "#f0f9ff", to: "#e0f2fe", accent: "#0369a1", glyph: "snowflake" },
  carpenter: { from: "#fffbeb", to: "#fde68a", accent: "#b45309", glyph: "hammer" },
  painting: { from: "#fdf2f8", to: "#fce7f3", accent: "#db2777", glyph: "roller" },
  "pest-control": { from: "#f0fdf4", to: "#dcfce7", accent: "#16a34a", glyph: "shield" },
  gardening: { from: "#ecfdf5", to: "#d1fae5", accent: "#059669", glyph: "leaf" },
  packers: { from: "#fff7ed", to: "#ffedd5", accent: "#ea580c", glyph: "box" },
  laundry: { from: "#eef2ff", to: "#e0e7ff", accent: "#4f46e5", glyph: "shirt" },
  beauty: { from: "#fdf4ff", to: "#fae8ff", accent: "#c026d3", glyph: "sparkle" },
  healthcare: { from: "#fef2f2", to: "#fee2e2", accent: "#dc2626", glyph: "heart" },
  education: { from: "#eff6ff", to: "#e0e7ff", accent: "#1d4ed8", glyph: "book" },
  event: { from: "#fff1f2", to: "#ffe4e6", accent: "#e11d48", glyph: "party" },
  catering: { from: "#fffbeb", to: "#fef3c7", accent: "#d97706", glyph: "utensils" },
  photography: { from: "#f5f3ff", to: "#ede9fe", accent: "#7c3aed", glyph: "camera" },
  advertising: { from: "#fff7ed", to: "#fed7aa", accent: "#ea580c", glyph: "megaphone" },
  "real-estate": { from: "#f0f9ff", to: "#e2e8f0", accent: "#0f172a", glyph: "home" },
  security: { from: "#f8fafc", to: "#e2e8f0", accent: "#334155", glyph: "shield" },
  mobile: { from: "#eef2ff", to: "#dbeafe", accent: "#2563eb", glyph: "phone" },
  automotive: { from: "#f1f5f9", to: "#e2e8f0", accent: "#0f172a", glyph: "car" },
  "pet-care": { from: "#fffbeb", to: "#ffedd5", accent: "#c2410c", glyph: "paw" },
  travel: { from: "#f0f9ff", to: "#cffafe", accent: "#0891b2", glyph: "compass" },
  legal: { from: "#f8fafc", to: "#e2e8f0", accent: "#1e293b", glyph: "scale" },
  accounting: { from: "#ecfdf5", to: "#d1fae5", accent: "#047857", glyph: "calculator" },
  "domestic-help": { from: "#fdf2f8", to: "#fce7f3", accent: "#be185d", glyph: "users" },
  solar: { from: "#fefce8", to: "#fef08a", accent: "#ca8a04", glyph: "sun" },
  rental: { from: "#f5f3ff", to: "#e0e7ff", accent: "#4338ca", glyph: "key" },
  tailoring: { from: "#fff1f2", to: "#fce7f3", accent: "#be123c", glyph: "scissors" },
  water: { from: "#ecfeff", to: "#cffafe", accent: "#0284c7", glyph: "droplet" },
  "construction-labour": { from: "#fff7ed", to: "#fef3c7", accent: "#b45309", glyph: "hammer" },
  religious: { from: "#fff7ed", to: "#fef3c7", accent: "#ea580c", glyph: "kalash" },
  "daily-needs": { from: "#f0fdf4", to: "#dcfce7", accent: "#15803d", glyph: "basket" },
};

const DEFAULT_THEME: Theme = {
  from: "#eef2ff",
  to: "#e0e7ff",
  accent: "#4f46e5",
  glyph: "sparkles",
};

function renderIconPath(glyph: string, color: string) {
  switch (glyph) {
    case "kalash":
      return (
        <g stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 7h12" />
          <path d="M16 7c-2.5 2.2-5 2.4-7 1.2M16 7c2.5 2.2 5 2.4 7 1.2" />
          <path d="M12 10h8c2.2 2.2 2.5 6.8 0 11H12c-2.5-4.2-2.2-8.8 0-11z" />
          <path d="M10 24h12" />
        </g>
      );
    case "droplet":
      return (
        <path
          d="M16 5.5C11.5 11 9 14.5 9 18a7 7 0 0 0 14 0c0-3.5-2.5-7-7-12.5z"
          stroke={color}
          strokeWidth="2.2"
          fill="none"
          strokeLinejoin="round"
        />
      );
    case "bolt":
      return (
        <path
          d="M17.5 4.5 8.5 17.5h6.5l-1 10 9.5-13h-6.5l.5-10z"
          stroke={color}
          strokeWidth="2.2"
          fill="none"
          strokeLinejoin="round"
        />
      );
    case "sun":
      return (
        <g stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round">
          <circle cx="16" cy="16" r="5" />
          <path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.2 2.2M22.3 22.3l2.2 2.2M24.5 7.5l-2.2 2.2M9.7 22.3l-2.2 2.2" />
        </g>
      );
    case "home":
      return (
        <path
          d="M5.5 15 16 6.5 26.5 15v11.5a1.5 1.5 0 0 1-1.5 1.5h-5.5v-7h-7v7H7a1.5 1.5 0 0 1-1.5-1.5V15z"
          stroke={color}
          strokeWidth="2.2"
          fill="none"
          strokeLinejoin="round"
        />
      );
    case "utensils":
      return (
        <g stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round">
          <path d="M8.5 6v8M11.5 6v8M8.5 10h3M10 14v12" />
          <path d="M21 6v20M21 6c2.5 0 4 2 4 5s-1.5 5-4 5" />
        </g>
      );
    case "camera":
      return (
        <g stroke={color} strokeWidth="2.2" fill="none" strokeLinejoin="round">
          <path d="M5.5 11.5a2 2 0 0 1 2-2h3l1.5-2.5h8l1.5 2.5h3a2 2 0 0 1 2 2V24a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2V11.5z" />
          <circle cx="16" cy="17.5" r="3.8" />
        </g>
      );
    case "leaf":
      return (
        <path
          d="M25 7c-9.5 0-16.5 5.5-17.5 15.5 8.5.5 15.5-4.5 17.5-15.5zM7.5 24.5l7.5-7.5"
          stroke={color}
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    default:
      return (
        <g stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="6.5" y="7.5" width="19" height="17" rx="3.5" />
          <path d="M11.5 14h9M11.5 19h5.5" />
        </g>
      );
  }
}

export function CategoryArtwork({
  slug,
  name,
  iconUrl,
  compact = false,
}: {
  slug: string;
  name: string;
  iconUrl?: string | null;
  compact?: boolean;
}) {
  const theme = CATEGORY_THEMES[slug] ?? DEFAULT_THEME;
  const hasImageUrl =
    typeof iconUrl === "string" &&
    (iconUrl.startsWith("http://") ||
      iconUrl.startsWith("https://") ||
      iconUrl.startsWith("/"));

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-black/5 ${
        compact ? "h-24 w-full" : "h-36 w-full"
      }`}
      style={{
        background: `linear-gradient(135deg, ${theme.from} 0%, ${theme.to} 100%)`,
      }}
    >
      <svg
        viewBox="0 0 320 140"
        className="h-full w-full"
        role="img"
        aria-label={name}
      >
        <circle
          cx="275"
          cy="24"
          r="52"
          fill={theme.accent}
          fillOpacity="0.08"
        />
        <circle
          cx="42"
          cy="118"
          r="40"
          fill={theme.accent}
          fillOpacity="0.07"
        />

        {hasImageUrl ? (
          <image
            href={iconUrl}
            x="20"
            y="22"
            width="64"
            height="64"
            preserveAspectRatio="xMidYMid meet"
          />
        ) : (
          <g transform="translate(22, 26) scale(2.1)">
            {renderIconPath(theme.glyph, theme.accent)}
          </g>
        )}

        <text
          x="104"
          y="64"
          fill="#0f172a"
          fontSize="16"
          fontWeight="700"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          {name.length > 22 ? `${name.slice(0, 21)}…` : name}
        </text>
        <text
          x="104"
          y="86"
          fill={theme.accent}
          fontSize="11"
          fontWeight="600"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          EXPLORE SERVICES
        </text>
      </svg>
    </div>
  );
}
import type { StyleSystem } from "./types";

export const paperStyle: StyleSystem = {
  id: "paper",
  label: "纸面",
  colors: {
    pageBg: "#f5f1e8",
    topbarBg: "#f7f2e9",
    panelBg: "#fbf8f2",
    cardBg: "#fffdf8",
    cardBgSoft: "#f9f4ec",

    textPrimary: "#4e4336",
    textSecondary: "#6f6458",
    textMuted: "#8a7d6d",

    border: "rgba(92, 74, 48, 0.10)",
    borderSoft: "rgba(92, 74, 48, 0.08)",

    accent: "#7a5af8",
    accentHover: "#6947f0",
    accentPressed: "#5f3fe6",
    accentText: "#ffffff",

    statusIdea: "#a39a8f",
    statusOutline: "#b39ddb",
    statusDrafting: "#8bb8e8",
    statusReview: "#f0bf8c",
    statusCompleted: "#9cc9a3",
    statusArchived: "#8b8b8b",
  },
  radius: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 24,
    xl: 28,
    pill: 999,
  },
  shadow: {
    insetSoft: "0 1px 0 rgba(255,255,255,0.7) inset",
    panel: "0 4px 10px rgba(92,74,48,0.05)",
    panelHover: "0 6px 14px rgba(92,74,48,0.07)",
    card: "0 10px 24px rgba(92,74,48,0.06)",
    cardHover: "0 14px 28px rgba(92,74,48,0.08)",
    cardPressed: "0 8px 18px rgba(92,74,48,0.06)",
    button: "0 10px 22px rgba(122,90,248,0.28)",
    buttonHover: "0 12px 24px rgba(122,90,248,0.32)",
    buttonPressed: "0 6px 12px rgba(122,90,248,0.20)",
    buttonSoft: "0 6px 14px rgba(92,74,48,0.08)",
  },
  layout: {
    topbarHeight: 64,
    contentMaxWidth: 1200,
  },
  motion: {
    fast: "140ms ease",
    normal: "180ms ease",
  },
};
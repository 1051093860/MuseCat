import type { StyleSystem } from "./types";

export const inkStyle: StyleSystem = {
  id: "ink",
  label: "墨色",
  colors: {
    pageBg: "#ece7de",
    topbarBg: "#f1ece3",
    panelBg: "#f8f4ec",
    cardBg: "#fffaf2",
    cardBgSoft: "#f5efe5",

    textPrimary: "#352d26",
    textSecondary: "#5a5045",
    textMuted: "#7d7468",

    border: "rgba(70, 56, 40, 0.12)",
    borderSoft: "rgba(70, 56, 40, 0.09)",

    accent: "#5f4fd6",
    accentHover: "#4e3fc2",
    accentPressed: "#4134aa",
    accentText: "#ffffff",

    statusIdea: "#9a9087",
    statusOutline: "#9a8ac8",
    statusDrafting: "#7aa6d4",
    statusReview: "#d7a56b",
    statusCompleted: "#86b38e",
    statusArchived: "#7f7f7f",
  },
  radius: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 22,
    xl: 26,
    pill: 999,
  },
  shadow: {
    insetSoft: "0 1px 0 rgba(255,255,255,0.55) inset",
    panel: "0 4px 10px rgba(50,40,30,0.06)",
    panelHover: "0 6px 14px rgba(50,40,30,0.09)",
    card: "0 10px 24px rgba(50,40,30,0.08)",
    cardHover: "0 14px 28px rgba(50,40,30,0.11)",
    cardPressed: "0 8px 18px rgba(50,40,30,0.07)",
    button: "0 10px 22px rgba(95,79,214,0.30)",
    buttonHover: "0 12px 24px rgba(95,79,214,0.36)",
    buttonPressed: "0 6px 12px rgba(95,79,214,0.22)",
    buttonSoft: "0 6px 14px rgba(50,40,30,0.09)",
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
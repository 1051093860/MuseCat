import type { StyleSystem } from "./types";

export const studioStyle: StyleSystem = {
  id: "studio",
  label: "工作室",
  colors: {
    pageBg: "#f4f5f7",
    topbarBg: "#fbfcfe",
    panelBg: "#ffffff",
    cardBg: "#ffffff",
    cardBgSoft: "#f7f8fb",

    textPrimary: "#242b38",
    textSecondary: "#5d6678",
    textMuted: "#7b8497",

    border: "rgba(74, 88, 120, 0.12)",
    borderSoft: "rgba(74, 88, 120, 0.08)",

    accent: "#6c5ce7",
    accentHover: "#5a49dc",
    accentPressed: "#4b3ec8",
    accentText: "#ffffff",

    statusIdea: "#9aa3ad",
    statusOutline: "#a99ae6",
    statusDrafting: "#7db4f2",
    statusReview: "#efb77f",
    statusCompleted: "#8fc79d",
    statusArchived: "#8f96a3",
  },
  radius: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 22,
    xl: 24,
    pill: 999,
  },
  shadow: {
    insetSoft: "0 1px 0 rgba(255,255,255,0.7) inset",
    panel: "0 4px 12px rgba(30,40,60,0.05)",
    panelHover: "0 8px 18px rgba(30,40,60,0.08)",
    card: "0 10px 24px rgba(30,40,60,0.06)",
    cardHover: "0 16px 30px rgba(30,40,60,0.10)",
    cardPressed: "0 8px 18px rgba(30,40,60,0.07)",
    button: "0 10px 20px rgba(108,92,231,0.28)",
    buttonHover: "0 14px 26px rgba(108,92,231,0.34)",
    buttonPressed: "0 6px 12px rgba(108,92,231,0.20)",
    buttonSoft: "0 6px 14px rgba(30,40,60,0.08)",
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
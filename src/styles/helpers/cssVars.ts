import type { CSSProperties } from "react";
import type { StyleSystem } from "../systems/types";

export function buildCssVars(style: StyleSystem): CSSProperties {
  return {
    ["--page-bg" as any]: style.colors.pageBg,
    ["--topbar-bg" as any]: style.colors.topbarBg,
    ["--panel-bg" as any]: style.colors.panelBg,
    ["--card-bg" as any]: style.colors.cardBg,
    ["--card-bg-soft" as any]: style.colors.cardBgSoft,

    ["--text-primary" as any]: style.colors.textPrimary,
    ["--text-secondary" as any]: style.colors.textSecondary,
    ["--text-muted" as any]: style.colors.textMuted,

    ["--border" as any]: style.colors.border,
    ["--border-soft" as any]: style.colors.borderSoft,

    ["--accent" as any]: style.colors.accent,
    ["--accent-hover" as any]: style.colors.accentHover,
    ["--accent-pressed" as any]: style.colors.accentPressed,
    ["--accent-text" as any]: style.colors.accentText,

    ["--shadow-panel" as any]: style.shadow.panel,
    ["--shadow-card" as any]: style.shadow.card,
    ["--shadow-button" as any]: style.shadow.button,
  };
}
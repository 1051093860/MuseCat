import type { StyleSystem } from "../systems/types";

export function createRecipes(style: StyleSystem) {
  return {
    page: {
      root: {
        background: style.colors.pageBg,
        minHeight: "100vh",
      },
    },

    topbar: {
      root: {
        height: "100%",
        borderBottom: `1px solid ${style.colors.border}`,
        background: style.colors.topbarBg,
        boxShadow: style.shadow.insetSoft,
      },
    },

    iconTrigger: {
      root: {
        color: style.colors.accent,
        background: style.colors.panelBg,
        border: `1px solid ${style.colors.borderSoft}`,
        boxShadow: `${style.shadow.insetSoft}, ${style.shadow.panel}`,
        transition: `all ${style.motion.fast}`,
      },
    },

    userTrigger: {
      padding: "6px 10px",
      borderRadius: style.radius.pill,
      border: `1px solid ${style.colors.border}`,
      background: style.colors.panelBg,
      boxShadow: `${style.shadow.insetSoft}, ${style.shadow.panel}`,
      transition: `transform ${style.motion.fast}, box-shadow ${style.motion.fast}, background ${style.motion.fast}`,
    },

    card: {
      root: {
        background: `linear-gradient(180deg, ${style.colors.cardBg} 0%, ${style.colors.cardBgSoft} 100%)`,
        borderColor: style.colors.borderSoft,
        boxShadow: `0 1px 0 rgba(255,255,255,0.92) inset, ${style.shadow.card}`,
        transition: `transform ${style.motion.fast}, box-shadow ${style.motion.fast}`,
        cursor: "pointer",
      },
    },

    primaryButton: {
      root: {
        background: `linear-gradient(180deg, ${style.colors.accent} 0%, ${style.colors.accentHover} 100%)`,
        color: style.colors.accentText,
        boxShadow: `0 1px 0 rgba(255,255,255,0.35) inset, ${style.shadow.button}`,
        transition: `transform ${style.motion.fast}, box-shadow ${style.motion.fast}, background ${style.motion.fast}`,
      },
    },

    secondaryButton: {
      root: {
        background: style.colors.panelBg,
        color: style.colors.textPrimary,
        border: `1px solid ${style.colors.borderSoft}`,
        boxShadow: `${style.shadow.insetSoft}, ${style.shadow.buttonSoft}`,
        transition: `all ${style.motion.fast}`,
      },
    },

    softInput: {
      input: {
        background: style.colors.panelBg,
        borderColor: style.colors.borderSoft,
        color: style.colors.textPrimary,
        boxShadow:
          "inset 0 1px 2px rgba(0,0,0,0.04), inset 0 -1px 0 rgba(255,255,255,0.6)",
        transition: `border-color ${style.motion.fast}, box-shadow ${style.motion.fast}`,
      },
      label: {
        color: style.colors.textMuted,
        fontWeight: 500,
      },
    },

    statusBadge: {
      root: {
        boxShadow:
          "0 1px 0 rgba(255,255,255,0.7) inset, 0 1px 2px rgba(0,0,0,0.05)",
      },
    },

    emptyState: {
      root: {
        background: style.colors.panelBg,
        border: `1px solid ${style.colors.borderSoft}`,
        borderRadius: style.radius.lg,
        boxShadow: `${style.shadow.insetSoft}, ${style.shadow.panel}`,
      },
    },

    sectionCard: {
      root: {
        background: style.colors.panelBg,
        border: `1px solid ${style.colors.borderSoft}`,
        borderRadius: style.radius.lg,
        boxShadow: `${style.shadow.insetSoft}, ${style.shadow.panel}`,
      },
    },
  } as const;
}
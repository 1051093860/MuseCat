export type StylePreset = "paper" | "ink" | "studio";
export type ThemeMode = "light" | "dark" | "auto";
export type BookshelfDensity = "comfortable" | "compact";

export interface StyleSystem {
  id: StylePreset;
  label: string;

  colors: {
    pageBg: string;
    topbarBg: string;
    panelBg: string;
    cardBg: string;
    cardBgSoft: string;

    textPrimary: string;
    textSecondary: string;
    textMuted: string;

    border: string;
    borderSoft: string;

    accent: string;
    accentHover: string;
    accentPressed: string;
    accentText: string;

    statusIdea: string;
    statusOutline: string;
    statusDrafting: string;
    statusReview: string;
    statusCompleted: string;
    statusArchived: string;
  };

  radius: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    pill: number;
  };

  shadow: {
    insetSoft: string;
    panel: string;
    panelHover: string;
    card: string;
    cardHover: string;
    cardPressed: string;
    button: string;
    buttonHover: string;
    buttonPressed: string;
    buttonSoft: string;
  };

  layout: {
    topbarHeight: number;
    contentMaxWidth: number;
  };

  motion: {
    fast: string;
    normal: string;
  };
}
"use client";

import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";

import { useUiPreferencesStore } from "@/stores/uiPreferencesStore";
import { getStyleSystem } from "@/styles/systems";
import { createRecipes } from "@/styles/helpers/recipes";
import { createWorkStatusStyles } from "@/styles/helpers/status";
import { buildCssVars } from "@/styles/helpers/cssVars";

const StyleContext = createContext<ReturnType<typeof buildStyleContext> | null>(null);

function buildStyleContext(preset: "paper" | "ink" | "studio") {
  const style = getStyleSystem(preset);
  return {
    style,
    recipes: createRecipes(style),
    workStatusStyles: createWorkStatusStyles(style),
    cssVars: buildCssVars(style),
  };
}

export function StyleProvider({ children }: { children: ReactNode }) {
  const stylePreset = useUiPreferencesStore((s) => s.stylePreset);

  const value = useMemo(() => buildStyleContext(stylePreset), [stylePreset]);

  return <StyleContext.Provider value={value}>{children}</StyleContext.Provider>;
}

export function useStyleSystem() {
  const ctx = useContext(StyleContext);
  if (!ctx) {
    throw new Error("useStyleSystem must be used within StyleProvider");
  }
  return ctx;
}
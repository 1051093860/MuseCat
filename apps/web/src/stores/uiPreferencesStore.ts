"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BookshelfDensity, StylePreset, ThemeMode } from "@/styles/systems/types";

interface UiPreferencesState {
  themeMode: ThemeMode;
  stylePreset: StylePreset;
  bookshelfDensity: BookshelfDensity;

  setThemeMode: (mode: ThemeMode) => void;
  setStylePreset: (preset: StylePreset) => void;
  setBookshelfDensity: (density: BookshelfDensity) => void;
}

export const useUiPreferencesStore = create<UiPreferencesState>()(
  persist(
    (set) => ({
      themeMode: "light",
      stylePreset: "paper",
      bookshelfDensity: "comfortable",

      setThemeMode: (themeMode) => set({ themeMode }),
      setStylePreset: (stylePreset) => set({ stylePreset }),
      setBookshelfDensity: (bookshelfDensity) => set({ bookshelfDensity }),
    }),
    {
      name: "syousetu-ui-preferences",
    }
  )
);
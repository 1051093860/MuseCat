"use client";

import { MantineProvider, createTheme } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { useMemo } from "react";

import { useUiPreferencesStore } from "@/stores/uiPreferencesStore";
import { getStyleSystem } from "@/styles/systems";
import { StyleProvider } from "@/components/ui/StyleProvider/StyleProvider";

export function AppProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  const themeMode = useUiPreferencesStore((s) => s.themeMode);
  const stylePreset = useUiPreferencesStore((s) => s.stylePreset);

  const style = getStyleSystem(stylePreset);

  const theme = useMemo(
    () =>
      createTheme({
        primaryColor: "violet",
        defaultRadius: "md",
        fontFamily:
          'Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        headings: {
          fontFamily:
            'Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
        },
        colors: {
          brand: [
            "#f3efff",
            "#e4dbff",
            "#c9b7ff",
            "#ae92ff",
            "#9773fc",
            style.colors.accent,
            style.colors.accentHover,
            style.colors.accentPressed,
            "#4b2fb0",
            "#3f288f",
          ],
        },
      }),
    [style]
  );

  const forceColorScheme = themeMode === "auto" ? undefined : themeMode;

  return (
    <MantineProvider theme={theme} forceColorScheme={forceColorScheme}>
      <StyleProvider>
        <ModalsProvider>
          <Notifications position="top-right" />
          {children}
        </ModalsProvider>
      </StyleProvider>
    </MantineProvider>
  );
}
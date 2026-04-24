"use client";

import { SegmentedControl, Stack, Text } from "@mantine/core";
import { useUiPreferencesStore } from "@/stores/uiPreferencesStore";

export function ThemeSwitcher() {
  const themeMode = useUiPreferencesStore((s) => s.themeMode);
  const setThemeMode = useUiPreferencesStore((s) => s.setThemeMode);

  return (
    <Stack gap={6}>
      <Text size="sm" fw={500}>
        主题
      </Text>
      <SegmentedControl
        fullWidth
        value={themeMode}
        onChange={(value) => setThemeMode(value as any)}
        data={[
          { label: "浅色", value: "light" },
          { label: "深色", value: "dark" },
          { label: "系统", value: "auto" },
        ]}
      />
    </Stack>
  );
}
"use client";

import { SegmentedControl, Stack, Text } from "@mantine/core";
import { useUiPreferencesStore } from "@/stores/uiPreferencesStore";

export function StylePresetSwitcher() {
  const stylePreset = useUiPreferencesStore((s) => s.stylePreset);
  const setStylePreset = useUiPreferencesStore((s) => s.setStylePreset);

  return (
    <Stack gap={6}>
      <Text size="sm" fw={500}>
        风格
      </Text>
      <SegmentedControl
        fullWidth
        value={stylePreset}
        onChange={(value) => setStylePreset(value as any)}
        data={[
          { label: "纸面", value: "paper" },
          { label: "墨色", value: "ink" },
          { label: "工作室", value: "studio" },
        ]}
      />
    </Stack>
  );
}
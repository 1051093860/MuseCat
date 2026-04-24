"use client";

import { SegmentedControl, Stack, Text } from "@mantine/core";
import { useUiPreferencesStore } from "@/stores/uiPreferencesStore";

export function DensitySwitcher() {
  const density = useUiPreferencesStore((s) => s.bookshelfDensity);
  const setDensity = useUiPreferencesStore((s) => s.setBookshelfDensity);

  return (
    <Stack gap={6}>
      <Text size="sm" fw={500}>
        书架密度
      </Text>
      <SegmentedControl
        fullWidth
        value={density}
        onChange={(value) => setDensity(value as any)}
        data={[
          { label: "舒适", value: "comfortable" },
          { label: "紧凑", value: "compact" },
        ]}
      />
    </Stack>
  );
}
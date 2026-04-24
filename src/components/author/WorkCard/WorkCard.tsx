"use client";

import { Badge, Button, Card, Stack, Text } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import type { WorkListItem } from "@/features/works/types";
import { useStyleSystem } from "@/components/ui/StyleProvider/StyleProvider";
import { useUiPreferencesStore } from "@/stores/uiPreferencesStore";

export function WorkCard({ work }: { work: WorkListItem }) {
  const { recipes, style, workStatusStyles } = useStyleSystem();
  const density = useUiPreferencesStore((s) => s.bookshelfDensity);
  const status = workStatusStyles[work.status];

  return (
    <Card
      radius={style.radius.lg}
      p={density === "comfortable" ? "lg" : "md"}
      withBorder
      styles={recipes.card}
      className="ui-hover-card ui-active-card"
    >
      <Stack gap={density === "comfortable" ? "md" : "sm"}>
        <div
          style={{
            width: 44,
            height: 6,
            borderRadius: 999,
            background: "rgba(90, 99, 122, 0.14)",
            boxShadow: "0 1px 0 rgba(255,255,255,0.8) inset",
          }}
        />

        <Stack gap={6}>
          <Text fw={700} size={density === "comfortable" ? "lg" : "md"} c={style.colors.textPrimary} lineClamp={1}>
            {work.title}
          </Text>

          <Text size="sm" c={style.colors.textSecondary} lineClamp={density === "comfortable" ? 2 : 1}>
            {work.summary}
          </Text>
        </Stack>

        <Badge
          radius="xl"
          variant="light"
          styles={{
            root: {
              ...recipes.statusBadge.root,
              background: status.lightBg,
              color: status.text,
            },
          }}
        >
          {status.label}
        </Badge>

        <Stack gap={4}>
          <Text size="sm" c={style.colors.textMuted}>
            最近编辑：{work.updatedAt}
          </Text>

          {work.currentNodeLabel ? (
            <Text size="sm" c={style.colors.textMuted}>
              {work.currentNodeLabel}
            </Text>
          ) : null}

          <Text size="sm" c={style.colors.textMuted}>
            {work.chapterCount} 章 · {work.wordCount.toLocaleString()} 字
          </Text>
        </Stack>

        <Button
          fullWidth
          radius="xl"
          rightSection={<IconChevronRight size={16} />}
          styles={recipes.primaryButton}
          className="ui-hover-primary ui-active-primary"
        >
          继续
        </Button>
      </Stack>
    </Card>
  );
}
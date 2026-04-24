"use client";

import { Button, Stack, Text, Title } from "@mantine/core";
import { useStyleSystem } from "@/components/ui/StyleProvider/StyleProvider";

export function EmptyState({
  title,
  description,
  actionLabel,
}: {
  title: string;
  description: string;
  actionLabel: string;
}) {
  const { recipes, style } = useStyleSystem();

  return (
    <Stack
      align="center"
      justify="center"
      gap="sm"
      p="xl"
      style={recipes.emptyState.root}
    >
      <Title order={3} c={style.colors.textPrimary}>
        {title}
      </Title>
      <Text c={style.colors.textMuted} ta="center">
        {description}
      </Text>
      <Button radius="xl" styles={recipes.primaryButton} className="ui-hover-primary ui-active-primary">
        {actionLabel}
      </Button>
    </Stack>
  );
}
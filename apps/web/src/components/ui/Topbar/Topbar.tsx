"use client";

import { Group, Paper, Text } from "@mantine/core";
import { usePathname } from "next/navigation";

import { getAuthorPageTitle } from "@/lib/constants/pageTitles";
import { useStyleSystem } from "@/components/ui/StyleProvider/StyleProvider";
import { NotificationsMenu } from "./NotificationsMenu";
import { SettingsMenu } from "./SettingsMenu";
import { UserMenu } from "./UserMenu";

export function Topbar() {
  const pathname = usePathname();
  const title = getAuthorPageTitle(pathname);
  const { recipes, style } = useStyleSystem();

  return (
    <Paper px="lg" py="md" radius={0} style={recipes.topbar.root}>
      <Group justify="space-between" align="center" h="100%">
        <Text fw={700} size="lg" c={style.colors.textPrimary}>
          {title}
        </Text>

        <Group gap="xs">
          <NotificationsMenu />
          <SettingsMenu />
          <UserMenu />
        </Group>
      </Group>
    </Paper>
  );
}
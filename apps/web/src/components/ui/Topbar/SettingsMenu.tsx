"use client";

import { ActionIcon, Divider, Menu, Stack, Text } from "@mantine/core";
import { IconSettings } from "@tabler/icons-react";
import { usePathname } from "next/navigation";

import { getAuthorPageSettings } from "@/lib/constants/pageSettings";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher/ThemeSwitcher";
import { useStyleSystem } from "@/components/ui/StyleProvider/StyleProvider";

export function SettingsMenu() {
  const pathname = usePathname();
  const pageItems = getAuthorPageSettings(pathname);
  const { recipes } = useStyleSystem();

  return (
    <Menu shadow="md" width={340} position="bottom-end" closeOnItemClick={false}>
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          radius="xl"
          size="lg"
          styles={recipes.iconTrigger}
          className="ui-hover-panel"
        >
          <IconSettings size={18} />
        </ActionIcon>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Label>当前页面</Menu.Label>

        {pageItems.length === 0 ? (
          <Text px="sm" py="xs" size="sm" c="dimmed">
            当前页面暂无专属设置
          </Text>
        ) : (
          pageItems.map((item) => (
            <Menu.Item key={item.key} leftSection={item.icon}>
              <Stack gap={2}>
                <Text size="sm" fw={600}>
                  {item.label}
                </Text>
                {item.description ? (
                  <Text size="xs" c="dimmed">
                    {item.description}
                  </Text>
                ) : null}
              </Stack>
            </Menu.Item>
          ))
        )}

        <Divider my="xs" />
        <Menu.Label>通用设置</Menu.Label>

        <div style={{ padding: 12 }}>
          <ThemeSwitcher />
        </div>
      </Menu.Dropdown>
    </Menu>
  );
}
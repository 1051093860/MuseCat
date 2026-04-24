"use client";

import { ActionIcon, Indicator, Menu, Stack, Text } from "@mantine/core";
import { IconBell } from "@tabler/icons-react";
import { useStyleSystem } from "@/components/ui/StyleProvider/StyleProvider";

const mockNotifications = [
  { id: "n1", title: "提纲生成完成", description: "《灰烬回廊》的章节提纲已更新" },
  { id: "n2", title: "审阅建议已准备", description: "第 12 章生成了新的审阅建议" },
];

export function NotificationsMenu() {
  const { recipes } = useStyleSystem();
  return (
    <Menu shadow="md" width={320} position="bottom-end">
      <Menu.Target>
        <Indicator
          inline
          label={mockNotifications.length}
          size={16}
          disabled={mockNotifications.length === 0}
        >
          <ActionIcon
            variant="subtle"
            radius="xl"
            size="lg"
            styles={recipes.iconTrigger}
            className="ui-hover-panel"
          >
            <IconBell size={18} />
          </ActionIcon>
        </Indicator>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Label>通知</Menu.Label>

        {mockNotifications.map((item) => (
          <Menu.Item key={item.id}>
            <Stack gap={2}>
              <Text size="sm" fw={600}>
                {item.title}
              </Text>
              <Text size="xs" c="dimmed">
                {item.description}
              </Text>
            </Stack>
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}
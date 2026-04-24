"use client";

import { Avatar, Group, Menu, Text, UnstyledButton } from "@mantine/core";
import {
  IconChevronDown,
  IconLogout,
  IconSettings,
  IconUser,
} from "@tabler/icons-react";

import { useStyleSystem } from "@/components/ui/StyleProvider/StyleProvider";

export function UserMenu() {
  const { recipes, style } = useStyleSystem();

  return (
    <Menu shadow="md" width={220} position="bottom-end">
      <Menu.Target>
        <UnstyledButton style={recipes.userTrigger} className="ui-hover-panel ui-hover-lift">
          <Group gap={8} wrap="nowrap">
            <Avatar size={28} radius="xl" color="violet">
              L
            </Avatar>
            <IconChevronDown size={14} color={style.colors.textMuted} />
          </Group>
        </UnstyledButton>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Label>当前用户</Menu.Label>

        <div style={{ padding: "8px 12px" }}>
          <Text size="sm" fw={600}>
            Liang
          </Text>
          <Text size="xs" c="dimmed">
            author@syousetu.studio
          </Text>
        </div>

        <Menu.Divider />

        <Menu.Item leftSection={<IconUser size={16} />}>个人资料</Menu.Item>
        <Menu.Item leftSection={<IconSettings size={16} />}>账户设置</Menu.Item>
        <Menu.Item color="red" leftSection={<IconLogout size={16} />}>
          退出登录
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
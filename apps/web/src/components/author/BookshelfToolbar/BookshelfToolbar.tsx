"use client";

import {
  Button,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconPlus, IconSearch } from "@tabler/icons-react";
import { useStyleSystem } from "@/components/ui/StyleProvider/StyleProvider";

export function BookshelfToolbar() {
  const { recipes } = useStyleSystem();
  return (
    <Stack gap="md">
      <Group justify="space-between" align="end">
        <div>
          <Title order={2}>我的书架</Title>
          <Text c="dimmed" size="sm" mt={6}>
            继续你的作品，或创建一个新的故事。
          </Text>
        </div>

        <Button
          size="md"
          radius="xl"
          leftSection={<IconPlus size={16} />}
          styles={recipes.primaryButton}
        >
          新建小说
        </Button>
      </Group>

      <Group align="end" grow>
        <TextInput
          label="搜索作品"
          placeholder="按标题或简介搜索"
          leftSection={<IconSearch size={16} />}
          radius="xl"
          styles={recipes.softInput}
          classNames={{ input: "ui-hover-input ui-focus-input" }}
        />

        <Select
          label="状态"
          placeholder="全部状态"
          defaultValue="all"
          data={[
            { value: "all", label: "全部状态" },
            { value: "idea", label: "创意中" },
            { value: "outline", label: "提纲中" },
            { value: "drafting", label: "写作中" },
            { value: "review", label: "审阅中" },
            { value: "completed", label: "已完成" },
          ]}
          radius="xl"
          styles={recipes.softInput}
          classNames={{ input: "ui-hover-input ui-focus-input" }}
        />
      </Group>
    </Stack>
  );
}
import type { ReactNode } from "react";
import { IconLayoutSidebarRight, IconSortAscending } from "@tabler/icons-react";

export interface SettingsMenuItem {
  key: string;
  label: string;
  description?: string;
  icon?: ReactNode;
}

export const AUTHOR_PAGE_SETTINGS: Array<{
  matcher: RegExp;
  items: SettingsMenuItem[];
}> = [
  {
    matcher: /^\/bookshelf$/,
    items: [
      {
        key: "bookshelf-density",
        label: "书架密度",
        description: "切换紧凑或舒适布局",
        icon: <IconLayoutSidebarRight size={16} />,
      },
      {
        key: "bookshelf-sort",
        label: "默认排序",
        description: "控制书架作品显示顺序",
        icon: <IconSortAscending size={16} />,
      },
    ],
  },
  {
    matcher: /^\/works\/[^/]+\/drafting\/[^/]+$/,
    items: [
      {
        key: "drafting-focus-mode",
        label: "专注模式",
        description: "减少干扰信息显示",
      },
      {
        key: "drafting-panel-visibility",
        label: "侧边面板",
        description: "控制世界观与角色面板显隐",
      },
    ],
  },
];

export function getAuthorPageSettings(pathname: string): SettingsMenuItem[] {
  const hit = AUTHOR_PAGE_SETTINGS.find((item) => item.matcher.test(pathname));
  return hit?.items ?? [];
}
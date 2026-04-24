import type { WorkStatus } from "@/features/works/types";
import type { StyleSystem } from "../systems/types";

export function createWorkStatusStyles(style: StyleSystem) {
  return {
    idea: {
      label: "创意中",
      lightBg: "rgba(163, 154, 143, 0.18)",
      text: style.colors.statusIdea,
    },
    outline: {
      label: "提纲中",
      lightBg: "rgba(179, 157, 219, 0.22)",
      text: style.colors.statusOutline,
    },
    drafting: {
      label: "写作中",
      lightBg: "rgba(139, 184, 232, 0.22)",
      text: style.colors.statusDrafting,
    },
    review: {
      label: "审阅中",
      lightBg: "rgba(240, 191, 140, 0.24)",
      text: style.colors.statusReview,
    },
    completed: {
      label: "已完成",
      lightBg: "rgba(156, 201, 163, 0.22)",
      text: style.colors.statusCompleted,
    },
    archived: {
      label: "已归档",
      lightBg: "rgba(139, 139, 139, 0.18)",
      text: style.colors.statusArchived,
    },
  } satisfies Record<
    WorkStatus,
    {
      label: string;
      lightBg: string;
      text: string;
    }
  >;
}
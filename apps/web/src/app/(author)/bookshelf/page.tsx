import { BookshelfPage } from "@/components/author/BookshelfPage/BookshelfPage";
import type { WorkListItem } from "@/features/works/types";

const mockWorks: WorkListItem[] = [
  {
    id: "w_001",
    title: "灰烬回廊",
    summary: "封闭都市中的记忆污染调查，从失踪案切入整座城市的裂缝。",
    status: "drafting",
    updatedAt: "今天 10:42",
    wordCount: 128400,
    chapterCount: 24,
    tags: ["悬疑", "都市"],
    progress: 62,
    coverUrl: null,
    currentNodeLabel: "第 12 章进行中",
  },
  {
    id: "w_002",
    title: "星港雨夜",
    summary: "港口殖民地背景下的群像科幻，强调多视角与线索回收。",
    status: "outline",
    updatedAt: "昨天 21:18",
    wordCount: 18200,
    chapterCount: 7,
    tags: ["科幻", "群像"],
    progress: 23,
    coverUrl: null,
    currentNodeLabel: "主线提纲整理中",
  },
  {
    id: "w_003",
    title: "无人神祇",
    summary: "后神话时代的调查叙事，围绕世界设定与人物关系推进。",
    status: "review",
    updatedAt: "4 月 18 日",
    wordCount: 96400,
    chapterCount: 19,
    tags: ["奇幻", "调查"],
    progress: 81,
    coverUrl: null,
    currentNodeLabel: "审阅第 19 章",
  },
  {
    id: "w_004",
    title: "白潮",
    summary: "海滨小镇里的成长与失踪事件，节奏偏安静与文学性。",
    status: "idea",
    updatedAt: "4 月 17 日",
    wordCount: 3600,
    chapterCount: 2,
    tags: ["现实", "成长"],
    progress: 8,
    coverUrl: null,
    currentNodeLabel: "世界观草稿",
  },
];

export default function BookshelfRoute() {
  return <BookshelfPage works={mockWorks} />;
}
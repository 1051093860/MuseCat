import type { WorkListItem } from "@/features/works/types";

const now = Date.now();
const hour = 60 * 60 * 1000;
const day = 24 * hour;

function formatUpdatedAt(ts: number): string {
  const diff = now - ts;

  if (diff < day) {
    const date = new Date(ts);
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `今天 ${hh}:${mm}`;
  }

  if (diff < day * 2) {
    const date = new Date(ts);
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `昨天 ${hh}:${mm}`;
  }

  const date = new Date(ts);
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

function makeWork(
  work: Omit<WorkListItem, "updatedAt"> & { updatedAtTs: number }
): WorkListItem {
  return {
    ...work,
    updatedAt: formatUpdatedAt(work.updatedAtTs),
  };
}

export const mockWorks: WorkListItem[] = [
  makeWork({
    id: "w_001",
    title: "灰烬回廊",
    summary: "封闭都市中的记忆污染调查，从失踪案切入整座城市的裂缝。",
    status: "drafting",
    updatedAtTs: now - 2 * hour,
    createdAtTs: now - 64 * day,
    wordCount: 128400,
    chapterCount: 24,
    tags: ["悬疑", "都市"],
    progress: 62,
    coverUrl: null,
    currentNodeLabel: "第 12 章进行中",
  }),
  makeWork({
    id: "w_002",
    title: "星港雨夜",
    summary: "港口殖民地背景下的群像科幻，强调多视角与线索回收。",
    status: "outline",
    updatedAtTs: now - 17 * hour,
    createdAtTs: now - 38 * day,
    wordCount: 18200,
    chapterCount: 7,
    tags: ["科幻", "群像"],
    progress: 23,
    coverUrl: null,
    currentNodeLabel: "主线提纲整理中",
  }),
  makeWork({
    id: "w_003",
    title: "无人神祇",
    summary: "后神话时代的调查叙事，围绕世界设定与人物关系推进。",
    status: "review",
    updatedAtTs: now - 2 * day,
    createdAtTs: now - 102 * day,
    wordCount: 96400,
    chapterCount: 19,
    tags: ["奇幻", "调查"],
    progress: 81,
    coverUrl: null,
    currentNodeLabel: "审阅第 19 章",
  }),
  makeWork({
    id: "w_004",
    title: "白潮",
    summary: "海滨小镇里的成长与失踪事件，节奏偏安静与文学性。",
    status: "idea",
    updatedAtTs: now - 3 * day,
    createdAtTs: now - 9 * day,
    wordCount: 3600,
    chapterCount: 2,
    tags: ["现实", "成长"],
    progress: 8,
    coverUrl: null,
    currentNodeLabel: "世界观草稿",
  }),
  makeWork({
    id: "w_005",
    title: "雾海档案",
    summary: "围绕异常现象记录展开的调查型叙事，强调章节线索的交叉回收。",
    status: "drafting",
    updatedAtTs: now - 5 * hour,
    createdAtTs: now - 27 * day,
    wordCount: 54300,
    chapterCount: 11,
    tags: ["悬疑", "调查"],
    progress: 41,
    coverUrl: null,
    currentNodeLabel: "第 6 章修订中",
  }),
  makeWork({
    id: "w_006",
    title: "风暴祷文",
    summary: "架空航海背景下的冒险故事，以人物关系链和阵营冲突为核心。",
    status: "drafting",
    updatedAtTs: now - 8 * day,
    createdAtTs: now - 48 * day,
    wordCount: 72300,
    chapterCount: 15,
    tags: ["奇幻", "冒险"],
    progress: 56,
    coverUrl: null,
    currentNodeLabel: "重写航线分支",
  }),
  makeWork({
    id: "w_007",
    title: "冬尽列车",
    summary: "封闭空间叙事，角色在长途列车中逐渐揭开彼此隐瞒的过去。",
    status: "completed",
    updatedAtTs: now - 14 * day,
    createdAtTs: now - 120 * day,
    wordCount: 151200,
    chapterCount: 28,
    tags: ["悬疑", "群像"],
    progress: 100,
    coverUrl: null,
    currentNodeLabel: "已完稿",
  }),
  makeWork({
    id: "w_008",
    title: "日蚀庭园",
    summary: "贵族庭园中的权谋与寓言式叙事，偏重角色欲望与象征系统。",
    status: "outline",
    updatedAtTs: now - 11 * day,
    createdAtTs: now - 22 * day,
    wordCount: 12400,
    chapterCount: 5,
    tags: ["奇幻", "权谋"],
    progress: 19,
    coverUrl: null,
    currentNodeLabel: "角色关系图整理中",
  }),
  makeWork({
    id: "w_009",
    title: "海雾协议",
    summary: "近未来海上城市背景的科幻悬疑，聚焦制度与个体选择的冲突。",
    status: "review",
    updatedAtTs: now - 4 * day,
    createdAtTs: now - 73 * day,
    wordCount: 88400,
    chapterCount: 18,
    tags: ["科幻", "悬疑"],
    progress: 76,
    coverUrl: null,
    currentNodeLabel: "校订终章",
  }),
  makeWork({
    id: "w_010",
    title: "七号观测站",
    summary: "边境观测设施中的慢热科幻故事，强调环境细节和人际张力。",
    status: "archived",
    updatedAtTs: now - 31 * day,
    createdAtTs: now - 180 * day,
    wordCount: 46700,
    chapterCount: 10,
    tags: ["科幻", "慢热"],
    progress: 34,
    coverUrl: null,
    currentNodeLabel: "已归档",
  }),
  makeWork({
    id: "w_011",
    title: "静水灯塔",
    summary: "以海岛灯塔为中心的现实题材故事，偏人物心理与地方氛围。",
    status: "idea",
    updatedAtTs: now - 13 * hour,
    createdAtTs: now - 6 * day,
    wordCount: 2100,
    chapterCount: 1,
    tags: ["现实", "心理"],
    progress: 5,
    coverUrl: null,
    currentNodeLabel: "人物草图",
  }),
  makeWork({
    id: "w_012",
    title: "无名剧场",
    summary: "戏中戏结构的都市奇谈，角色在舞台与现实之间逐步失衡。",
    status: "drafting",
    updatedAtTs: now - 6 * day,
    createdAtTs: now - 41 * day,
    wordCount: 63800,
    chapterCount: 13,
    tags: ["都市", "奇谈"],
    progress: 49,
    coverUrl: null,
    currentNodeLabel: "第 8 章拆分中",
  }),
];

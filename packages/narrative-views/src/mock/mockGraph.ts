import type { GraphEdge, GraphIssueMarker, GraphNode, GraphSearchResult, NodeKind } from "../core/types";

const kinds: Exclude<NodeKind, "project">[] = ["character", "event", "location", "organization", "item", "proposition", "chapter", "route"];
const titles = [
  "艾莉亚·史塔克", "琼恩·雪诺", "临冬城", "血色婚礼", "兰尼斯特家族", "北境继承权", "龙之石岛", "铁王座",
  "君临城", "提利昂·兰尼斯特", "珊莎·史塔克", "红色婚宴之梦", "守夜部队", "夜之守卫", "冰原狼", "第28章·国王之路",
  "第30章·风暴的开始", "北境叛乱", "灰水河渡口", "史塔克家族", "乔佛里·拜拉席恩", "凯特琳·徒利", "泰温·兰尼斯特", "瓦里斯",
  "布兰·史塔克", "罗柏·史塔克", "誓言之剑", "龙骨匕首", "君临密道", "莱安娜之谜"
];

const colorByKind: Record<NodeKind, string> = {
  project: "#f8fafc",
  character: "#3b82f6",
  event: "#ef4444",
  location: "#22c55e",
  organization: "#8b5cf6",
  item: "#f59e0b",
  proposition: "#a855f7",
  chapter: "#64748b",
  route: "#14b8a6"
};

const kindOverrides: Record<string, NodeKind> = {
  "临冬城": "location",
  "龙之石岛": "location",
  "君临城": "location",
  "灰水河渡口": "location",
  "君临密道": "location",
  "艾莉亚·史塔克": "character",
  "琼恩·雪诺": "character",
  "提利昂·兰尼斯特": "character",
  "珊莎·史塔克": "character",
  "布兰·史塔克": "character",
  "罗柏·史塔克": "character"
};

const storyProjectNode: GraphNode = {
  id: "node_project",
  kind: "project",
  title: "小说项目 · 冰与火之歌重构",
  shortTitle: "小说简介",
  subtitle: "项目根节点",
  summary: "整本小说的简介、主题、世界观入口。未选择任何节点时，故事图以它为中心展开。",
  importance: 5,
  status: "confirmed",
  tags: ["root", "项目", "小说简介"],
  x: 520,
  y: 360,
  props: { color: "#f8fafc", count: 30 }
};

const timelineLocationIds = ["node_3", "node_7", "node_9", "node_19", "node_29"];
const timelinePovIds = ["node_1", "node_2", "node_10", "node_11", "node_25", "node_26"];

const generatedNodes: GraphNode[] = titles.map((title, i) => {
  const kind = kindOverrides[title] ?? kinds[i % kinds.length];
  const ring = Math.floor(i / 10);
  const angle = (i / titles.length) * Math.PI * 2;
  const radius = 170 + ring * 85 + (i % 4) * 22;
  const id = `node_${i + 1}`;
  const timelineOrder = Math.max(1, Math.ceil((i + 1) / 2));
  const povCharacterId = timelinePovIds[i % timelinePovIds.length];
  const locationNodeId = timelineLocationIds[i % timelineLocationIds.length];
  const timelineLane = kind === "event" || kind === "route" ? "main" : kind === "character" || kind === "organization" ? "character" : kind === "proposition" || kind === "item" ? "secret" : kind === "location" ? "space" : "chapter";
  return {
    id,
    kind,
    title,
    shortTitle: title.length > 8 ? title.slice(0, 8) : title,
    subtitle: kind === "character" ? "人物" : kind === "event" ? "关键事件" : kind === "location" ? "地点" : kind === "chapter" ? "章节" : "设定节点",
    summary: `${title} 的大纲摘要。用于测试侧边编辑、搜索过滤和关系高亮。`,
    importance: 1 + (i % 5),
    status: i % 13 === 0 ? "review" : i % 9 === 0 ? "candidate" : i % 7 === 0 ? "draft" : "confirmed",
    tags: [kind, i % 2 === 0 ? "主线" : "支线", i % 3 === 0 ? "POV" : "背景"],
    x: Math.cos(angle) * radius + 520,
    y: Math.sin(angle) * radius + 360,
    props: {
      color: colorByKind[kind],
      count: 3 + (i % 29),
      timelineOrder,
      timelineDuration: kind === "chapter" ? 2 : 1,
      timelineLane,
      timelinePhase: timelineOrder <= 4 ? "开端" : timelineOrder <= 10 ? "第一幕" : timelineOrder <= 16 ? "第二幕前半" : timelineOrder <= 20 ? "中点" : timelineOrder <= 26 ? "第二幕后半" : "第三幕",
      chapterNo: `第 ${Math.max(1, Math.ceil((i + 1) / 3))} 章`,
      storyTime: `D+${Math.floor(i / 3)}`,
      povCharacterId: kind === "character" ? id : povCharacterId,
      locationNodeId: kind === "location" ? id : locationNodeId,
      participantNodeIds: kind === "character" ? [id] : [povCharacterId, timelinePovIds[(i + 2) % timelinePovIds.length]],
      beat: kind === "event" ? (i % 5 === 0 ? "转折" : "推进") : kind === "proposition" ? "信息投放" : kind === "chapter" ? "章节落点" : "结构节点",
      sceneGoal: kind === "event" ? "推动主线冲突，并改变至少一个人物状态。" : "",
      conflict: kind === "event" ? "目标、秘密与阵营压力发生碰撞。" : "",
      outcome: kind === "event" ? "产生新的线索、代价或关系变化。" : "",
      aiOpen: true,
      timelineLocked: false,
      timelineConfidence: i % 7 === 0 ? 0.42 : 0.82
    }
  };
});

export const mockNodes: GraphNode[] = [storyProjectNode, ...generatedNodes];

const edgeKinds: GraphEdge["kind"][] = ["causes", "participates_in", "located_in", "belongs_to", "foreshadows", "supports", "contradicts", "reveals", "relationship"];
const generatedEdges: GraphEdge[] = Array.from({ length: 76 }, (_, i) => {
  const source = generatedNodes[i % generatedNodes.length].id;
  const target = generatedNodes[(i * 7 + 5) % generatedNodes.length].id;
  const status: GraphEdge["status"] = i % 11 === 0 ? "historical" : i % 17 === 0 ? "hypothetical" : "active";
  const visibility: GraphEdge["visibility"] = "graph";
  return {
    id: `edge_${i + 1}`,
    source,
    target,
    kind: edgeKinds[i % edgeKinds.length],
    label: ["因果", "参与", "位于", "归属", "伏笔", "支持", "矛盾", "揭示", "关系"][i % edgeKinds.length],
    status,
    strength: 1 + (i % 5),
    visibility
  };
}).filter((e) => e.source !== e.target);

const projectEdges: GraphEdge[] = generatedNodes.slice(0, 14).map((node, i) => ({
  id: `edge_project_${i + 1}`,
  source: "node_project",
  target: node.id,
  kind: i % 2 === 0 ? "belongs_to" : "supports",
  label: i % 2 === 0 ? "包含" : "核心",
  status: "active",
  strength: 3 + (i % 3),
  visibility: "graph"
}));

const multiRelationDemo: GraphEdge[] = [
  { id: "edge_multi_1", source: "node_1", target: "node_2", kind: "relationship", label: "兄妹", status: "active", strength: 5, visibility: "graph" },
  { id: "edge_multi_2", source: "node_1", target: "node_2", kind: "supports", label: "信任", status: "active", strength: 4, visibility: "graph" },
  { id: "edge_multi_3", source: "node_2", target: "node_1", kind: "reveals", label: "知道秘密", status: "active", strength: 3, visibility: "graph" }
];

export const mockEdges: GraphEdge[] = [...projectEdges, ...generatedEdges, ...multiRelationDemo];

export const mockIssues: GraphIssueMarker[] = [
  { id: "issue_1", title: "临冬城防御状态冲突", severity: "critical", nodeIds: ["node_3", "node_4"], edgeIds: ["edge_2"] },
  { id: "issue_2", title: "琼恩身份暴露时间矛盾", severity: "high", nodeIds: ["node_2", "node_30"], edgeIds: ["edge_5"] },
  { id: "issue_3", title: "北境兵力数量不一致", severity: "medium", nodeIds: ["node_18", "node_20"], edgeIds: [] }
];

export const mockGraphSnapshot = { nodes: mockNodes, edges: mockEdges, issues: mockIssues };

export function mockSearchGraph(query: string): GraphSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return mockNodes
    .map((node, index) => {
      const exact = node.title.toLowerCase().includes(q) || node.tags.some((t) => t.toLowerCase().includes(q));
      const fuzzy = node.summary?.toLowerCase().includes(q) || false;
      const score = exact ? 0.96 - index * 0.004 : fuzzy ? 0.72 - index * 0.002 : index % 7 === 0 ? 0.55 - index * 0.001 : 0;
      return { id: `search_${node.id}`, nodeId: node.id, score: Math.max(0, Number(score.toFixed(2))), reason: exact ? "关键词命中名称/标签" : fuzzy ? "摘要匹配" : "语义相似候选" };
    })
    .filter((r) => r.score > 0.35)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

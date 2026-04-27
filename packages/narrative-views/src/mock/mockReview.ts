import type { FixProposal, ImpactStep, ReviewIssue, ReviewSnapshot } from "../core/types";

export const mockReviewIssues: ReviewIssue[] = [
  { id: "issue_1", title: "临冬城防御状态冲突", type: "conflict", severity: "critical", status: "new", summary: "血色婚礼之后，临冬城在不同节点中同时被描述为完好和破坏。", involvedNodeIds: ["node_3", "node_4", "node_16"], involvedEdgeIds: ["edge_2", "edge_7"] },
  { id: "issue_2", title: "艾莉亚身份暴露矛盾", type: "timeline", severity: "high", status: "new", summary: "艾莉亚在第32章被标记为已被识别，但第34章仍以匿名身份行动。", involvedNodeIds: ["node_1", "node_15"], involvedEdgeIds: [] },
  { id: "issue_3", title: "北境兵力数量不一致", type: "setting_drift", severity: "medium", status: "reviewing", summary: "北境军力在两个章节出现 6k 与 12k 两个版本。", involvedNodeIds: ["node_18", "node_20"], involvedEdgeIds: [] }
];

export const mockImpacts: ImpactStep[] = [
  { id: "impact_1", issueId: "issue_1", title: "影响地点状态", severity: "critical", description: "临冬城地图和故事图中的状态不一致。" },
  { id: "impact_2", issueId: "issue_1", title: "影响逃脱路线", severity: "high", description: "角色能否从东门离开取决于城防状态。" },
  { id: "impact_3", issueId: "issue_1", title: "影响第28章描述", severity: "medium", description: "章节大纲描述需要同步。" },
  { id: "impact_4", issueId: "issue_2", title: "影响人物可见信息", severity: "high", description: "角色视角中存在超前知识。" }
];

export const mockFixProposals: FixProposal[] = [
  { id: "fix_1", issueId: "issue_1", title: "方案 A：调整有效时间", summary: "将临冬城破坏状态的有效起点调整到血色婚礼之后。", confidence: 0.87, risk: "low", preview: [
    { target: "临冬城", field: "status.valid_from_event", before: "血色婚礼之前", after: "血色婚礼之后" },
    { target: "第28章", field: "描述", before: "临冬城已破坏", after: "临冬城表面平静，暗线正在形成" }
  ]},
  { id: "fix_2", issueId: "issue_1", title: "方案 B：标记为历史状态", summary: "保留两种状态，但将旧状态改成历史关系。", confidence: 0.72, risk: "medium", preview: [
    { target: "城墙状态", field: "edge_status", before: "active", after: "historical" }
  ]}
];

export const mockReviewSnapshot: ReviewSnapshot = { issues: mockReviewIssues, impacts: mockImpacts, proposals: mockFixProposals };

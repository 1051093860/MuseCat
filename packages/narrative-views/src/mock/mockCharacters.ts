import type { CharacterRelationSnapshot, CharacterRelationship, RelationEvent } from "../core/types";
import { mockNodes } from "./mockGraph";

const characterIds = [1, 2, 10, 11, 21, 22, 23, 25, 26, 30].map((n) => `node_${n}`);
const groupIds = [5, 13, 20].map((n) => `node_${n}`);

export const mockRelationships: CharacterRelationship[] = [
  { id: "rel_1", source: "node_1", target: "node_2", kind: "trust", label: "同族/信任", strength: 4, status: "active" },
  { id: "rel_2", source: "node_2", target: "node_30", kind: "knowledge", label: "身份秘密", strength: 5, status: "hidden" },
  { id: "rel_3", source: "node_5", target: "node_20", kind: "enemy", label: "敌对家族", strength: -5, status: "active" },
  { id: "rel_4", source: "node_10", target: "node_21", kind: "hatred", label: "政治仇恨", strength: -4, status: "active" },
  { id: "rel_5", source: "node_22", target: "node_26", kind: "blood", label: "母子", strength: 5, status: "historical" },
  { id: "rel_6", source: "node_11", target: "node_23", kind: "power", label: "被控制", strength: -2, status: "active" },
  { id: "rel_7", source: "node_25", target: "node_1", kind: "blood", label: "兄妹", strength: 4, status: "active" },
  { id: "rel_8", source: "node_26", target: "node_18", kind: "shared_experience", label: "共同经历", strength: 3, status: "broken" }
];

export const mockRelationEvents: RelationEvent[] = [
  { id: "rev_1", title: "临冬城议会", timeLabel: "280 AC", description: "家族关系与效忠关系稳定。" },
  { id: "rev_2", title: "罗柏出征", timeLabel: "298 AC 上半年", description: "史塔克家族进入战争状态。" },
  { id: "rev_3", title: "血色婚礼", timeLabel: "298 AC 下半年", relationshipId: "rel_3", description: "敌对关系激活，多个家族关系断裂。" },
  { id: "rev_4", title: "身份线索出现", timeLabel: "299 AC", relationshipId: "rel_2", description: "琼恩身份秘密进入可发现状态。" }
];

export const mockCharacterRelationSnapshot: CharacterRelationSnapshot = {
  characters: mockNodes.filter((n) => characterIds.includes(n.id)).map((n, i) => ({ ...n, x: 180 + (i % 5) * 190, y: 140 + Math.floor(i / 5) * 210 })),
  groups: mockNodes.filter((n) => groupIds.includes(n.id)).map((n, i) => ({ ...n, x: 260 + i * 260, y: 430 })),
  relationships: mockRelationships,
  events: mockRelationEvents
};

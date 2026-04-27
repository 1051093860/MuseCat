import type { Id } from "./common";
import type { GraphNode } from "./graph";
import type { NodeStatus } from "./common";
import type { MapDocument, MapTileErase, MapTileWrite, RpgMakerEngine } from "./map";
import type { RelationshipKind } from "./character";

export type NarrativePatch =
  | { kind: "create_node"; node: GraphNode }
  | { kind: "update_node"; nodeId: Id; patch: Partial<{ title: string; shortTitle: string; summary: string; importance: number; status: NodeStatus; tags: string[]; props: Record<string, unknown> }> }
  | { kind: "update_edge"; edgeId: Id; patch: Partial<{ label: string; status: "active" | "historical" | "hypothetical" | "deprecated" | "contradicted"; strength: number; visibility: "graph" | "inspector" | "hidden" | "retrieval_only" }> }
  | { kind: "update_node_layout"; nodeId: Id; x: number; y: number }
  | { kind: "update_map"; mapId: Id; patch: Partial<{ title: string; kind: MapDocument["kind"]; linkedLocationNodeId: Id; rpgMakerEngine: RpgMakerEngine; gridSize: number }> }
  | { kind: "create_map"; parentId?: Id; title: string }
  | { kind: "update_map_object"; mapObjectId: Id; patch: Partial<{ title: string; x: number; y: number; width: number; height: number; layerId: string; linkedNodeId: string; note: string }> }
  | { kind: "create_map_location_pin"; mapId: Id; layerId: Id; title: string; x: number; y: number; linkedNodeId: Id; color?: string }
  | { kind: "update_tile"; mapId: Id; layerId: Id; x: number; y: number; tile: string }
  | { kind: "erase_tile"; mapId: Id; layerId: Id; x: number; y: number }
  | { kind: "update_tiles_bulk"; mapId: Id; layerId: Id; cells: MapTileWrite[] }
  | { kind: "erase_tiles_bulk"; mapId: Id; layerId: Id; cells: MapTileErase[] }
  | { kind: "update_relationship"; relationshipId: Id; patch: Partial<{ label: string; strength: number; status: "active" | "historical" | "broken" | "hidden"; kind: RelationshipKind }> }
  | { kind: "mark_issue_decision"; issueId: Id; status: "fixed" | "intentional" | "ignored" | "deferred" }
  | { kind: "apply_fix_proposal"; proposalId: Id; issueId: Id };

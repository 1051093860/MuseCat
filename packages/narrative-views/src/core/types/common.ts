export type Id = string;

export type NodeKind =
  | "project"
  | "character"
  | "event"
  | "location"
  | "organization"
  | "item"
  | "proposition"
  | "chapter"
  | "route";

export type EdgeKind =
  | "causes"
  | "participates_in"
  | "located_in"
  | "belongs_to"
  | "foreshadows"
  | "pays_off"
  | "supports"
  | "contradicts"
  | "reveals"
  | "relationship";

export type NodeStatus = "confirmed" | "draft" | "candidate" | "review" | "deprecated";
export type VisibilityLevel = "primary" | "context" | "dimmed" | "hidden";
export type Severity = "low" | "medium" | "high" | "critical";
export type ViewportState = { x: number; y: number; zoom: number };

export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; width: number; height: number };

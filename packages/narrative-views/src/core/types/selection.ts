import type { Id } from "./common";

export type NarrativeSelection =
  | { kind: "empty" }
  | { kind: "node"; nodeId: Id }
  | { kind: "edge"; edgeId: Id }
  | { kind: "map"; mapId: Id }
  | { kind: "map_object"; mapObjectId: Id }
  | { kind: "character"; characterNodeId: Id }
  | { kind: "relationship"; relationshipId: Id }
  | { kind: "issue"; issueId: Id };

import type { Id } from "./common";
import type { GraphNode } from "./graph";

export type RelationshipKind =
  | "blood"
  | "ally"
  | "enemy"
  | "trust"
  | "hatred"
  | "power"
  | "trade"
  | "knowledge"
  | "love"
  | "shared_experience";

export type CharacterRelationship = {
  id: Id;
  source: Id;
  target: Id;
  kind: RelationshipKind;
  label: string;
  strength: number;
  status: "active" | "historical" | "broken" | "hidden";
};

export type RelationEvent = {
  id: Id;
  title: string;
  timeLabel: string;
  relationshipId?: Id;
  description: string;
};

export type CharacterRelationSnapshot = {
  characters: GraphNode[];
  groups: GraphNode[];
  relationships: CharacterRelationship[];
  events: RelationEvent[];
};

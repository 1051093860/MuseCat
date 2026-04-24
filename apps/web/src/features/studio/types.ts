export type StudioResourceKind = "story-outline" | "chapter-outline";

export type StudioViewType =
  | "graph"
  | "timeline"
  | "map"
  | "characters"
  | "outline";

export type StoryEntityType =
  | "character"
  | "location"
  | "event"
  | "item"
  | "organization"
  | "concept";

export type StoryRelationType =
  | "related_to"
  | "happens_at"
  | "participates_in"
  | "owns"
  | "conflicts_with"
  | "knows"
  | "causes";

export interface StudioResource {
  id: string;
  kind: StudioResourceKind;
  title: string;
  summary: string;
  chapterNo?: number;
  supportedViews: StudioViewType[];
}

export interface StoryEntitySummary {
  id: string;
  name: string;
  type: StoryEntityType;
  description: string;
  x: number;
  y: number;
}

export interface StoryRelationSummary {
  id: string;
  sourceId: string;
  targetId: string;
  label: string;
  type: StoryRelationType;
}

export interface TimelineEventSummary {
  id: string;
  label: string;
  axis: string;
  timeLabel: string;
  description: string;
}

export interface MapRegionSummary {
  id: string;
  name: string;
  zone: string;
  description: string;
}

export interface CharacterSummary {
  id: string;
  name: string;
  role: string;
  state: string;
  goal: string;
}

export interface ChapterOutlineSummary {
  id: string;
  premise: string;
  beatList: string[];
  risk: string;
}

export interface GraphViewState {
  selectedEntityId?: string;
  selectedEdgeId?: string;
  connectMode?: boolean;
}

export interface TimelineViewState {
  laneMode: "time" | "space" | "character";
  rangeStart: string;
  rangeEnd: string;
  selectedEventId?: string;
}

export interface MapViewState {
  zoom: number;
  activeZoneId?: string;
  activeLayer: "regions" | "routes" | "factions";
}

export interface CharacterViewState {
  selectedCharacterId?: string;
  sortBy: "importance" | "name" | "recent";
}

export interface OutlineViewState {
  activeSection: "goal" | "beats" | "notes";
}

export interface ResourceViewStateMap {
  graph?: GraphViewState;
  timeline?: TimelineViewState;
  map?: MapViewState;
  characters?: CharacterViewState;
  outline?: OutlineViewState;
}

export interface StudioWorkspaceState {
  activeResourceId: string;
  activeViewByResourceId: Record<string, StudioViewType>;
  helperOpen: boolean;
  helperWidth: number;
  viewStatesByResourceId: Record<string, ResourceViewStateMap>;
}

export interface AgentContextSnapshot {
  projectId: string;
  resourceId?: string;
  resourceKind?: StudioResourceKind;
  activeView?: StudioViewType;
  selectedEntityIds?: string[];
  visibleRange?: Record<string, unknown>;
}

export interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  contextSnapshot?: AgentContextSnapshot;
}

export interface AgentThread {
  id: string;
  title: string;
  messages: AgentMessage[];
}

export interface StudioProjectPayload {
  project: {
    id: string;
    title: string;
    summary: string;
    status: string;
  };
  resources: StudioResource[];
  storyData: {
    entities: StoryEntitySummary[];
    relations: StoryRelationSummary[];
    timelineEvents: TimelineEventSummary[];
    mapRegions: MapRegionSummary[];
    characters: CharacterSummary[];
    chapterOutlines: ChapterOutlineSummary[];
  };
  workspace: StudioWorkspaceState;
  helper: {
    thread: AgentThread;
  };
}

export interface AgentReplyInput {
  message: string;
  context: AgentContextSnapshot;
}

export interface AgentReplyPayload {
  message: AgentMessage;
}

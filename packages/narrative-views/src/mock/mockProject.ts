import type { DimensionFilter, LayerFilterState, NarrativeSelection, SearchFilterState, TypeFilterState } from "../core/types";
import { mockGraphSnapshot } from "./mockGraph";
import { mockMapSnapshot } from "./mockMap";
import { mockCharacterRelationSnapshot } from "./mockCharacters";
import { mockReviewSnapshot } from "./mockReview";

export const mockInitialFilters: {
  typeFilter: TypeFilterState;
  searchFilter: SearchFilterState;
  dimensionFilter: DimensionFilter;
  layerFilter: LayerFilterState;
} = {
  typeFilter: { nodeKinds: [], relationshipKinds: [], showDraft: true, showCandidates: true, showReview: true, neighborDepth: 2 },
  searchFilter: { query: "", mode: "hybrid", resultNodeIds: [], scoreByNodeId: {} },
  dimensionFilter: { timeline: "主线时间线", space: "全部地点", eventPhase: "全部", includeHistorical: true },
  layerFilter: { showIssues: true, showCandidates: true, showProvenance: true, activeMapLayerIds: [] }
};

export const mockProject = {
  graph: mockGraphSnapshot,
  map: mockMapSnapshot,
  characters: mockCharacterRelationSnapshot,
  review: mockReviewSnapshot,
  initialState: {
    activeWorkspace: "story_graph",
    selected: { kind: "empty" } as NarrativeSelection,
    hovered: { kind: "empty" } as NarrativeSelection,
    filters: mockInitialFilters
  }
};

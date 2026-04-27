"use client";
import { useMemo, useState } from "react";
import type {
  CharacterRelationSnapshot,
  DimensionFilter,
  GraphSearchResult,
  GraphSnapshot,
  Id,
  LayerFilterState,
  MapBrush,
  MapSnapshot,
  MapTool,
  NarrativePatch,
  NarrativeSelection,
  ReviewSnapshot,
  SearchFilterState,
  TypeFilterState
} from "../types";
import { mockProject } from "../../mock";
import { searchGraphNodes } from "../search/localNodeSearch";
import { applyPatchBundle } from "../patches/applyLocalPatch";

export type StudioWorkspace = "story_graph" | "map_editor" | "character_relations" | "review";

export type StudioDataCore = {
  graph: GraphSnapshot;
  map: MapSnapshot;
  characters: CharacterRelationSnapshot;
  review: ReviewSnapshot;
  selected: NarrativeSelection;
  hovered: NarrativeSelection;
  activeMapId: Id;
  activeIssueId: Id;
  activeTilesetTile: string;
  activeMapBrush: MapBrush;
  activeMapLayerId: Id;
  activeMapTool: MapTool;
  activeLocationNodeId: Id;
  filters: {
    typeFilter: TypeFilterState;
    searchFilter: SearchFilterState;
    dimensionFilter: DimensionFilter;
    layerFilter: LayerFilterState;
  };
  patches: NarrativePatch[];
  searchResults: GraphSearchResult[];
};

export type StudioDataState = StudioDataCore & {
  history: {
    past: StudioDataCore[];
    future: StudioDataCore[];
  };
};

function makeSingleTileBrush(tile: string): MapBrush {
  return { id: `brush:${tile}`, label: tile, width: 1, height: 1, cells: [{ dx: 0, dy: 0, tile }] };
}

function stateCore(s: StudioDataState): StudioDataCore {
  return {
    graph: s.graph,
    map: s.map,
    characters: s.characters,
    review: s.review,
    selected: s.selected,
    hovered: s.hovered,
    activeMapId: s.activeMapId,
    activeIssueId: s.activeIssueId,
    activeTilesetTile: s.activeTilesetTile,
    activeMapBrush: s.activeMapBrush,
    activeMapLayerId: s.activeMapLayerId,
    activeMapTool: s.activeMapTool,
    activeLocationNodeId: s.activeLocationNodeId,
    filters: s.filters,
    patches: s.patches,
    searchResults: s.searchResults
  };
}

function withHistory(core: StudioDataCore, history: StudioDataState["history"]): StudioDataState {
  return { ...core, history };
}

export function useStudioData() {
  const firstTile = mockProject.map.tilesets[0]?.tiles[0]?.id ?? "grass";
  const [state, setState] = useState<StudioDataState>(() => ({
    graph: structuredClone(mockProject.graph),
    map: structuredClone(mockProject.map),
    characters: structuredClone(mockProject.characters),
    review: structuredClone(mockProject.review),
    selected: { kind: "empty" },
    hovered: { kind: "empty" },
    activeMapId: mockProject.map.activeMapId,
    activeIssueId: mockProject.review.issues[0]?.id ?? "",
    activeTilesetTile: firstTile,
    activeMapBrush: makeSingleTileBrush(firstTile),
    activeMapLayerId: mockProject.map.layers.find((l) => l.mapId === mockProject.map.activeMapId && l.kind === "tile")?.id ?? "layer_terrain",
    activeMapTool: "paint",
    activeLocationNodeId: mockProject.graph.nodes.find((n) => n.kind === "location")?.id ?? "",
    filters: structuredClone(mockProject.initialState.filters),
    patches: [],
    searchResults: [],
    history: { past: [], future: [] }
  }));

  const actions = useMemo(() => ({
    select(selection: NarrativeSelection) {
      setState((s) => ({ ...s, selected: selection }));
    },
    hover(selection: NarrativeSelection) {
      setState((s) => ({ ...s, hovered: selection }));
    },
    setActiveMap(mapId: Id) {
      setState((s) => {
        const firstLayer = s.map.layers.find((l) => l.mapId === mapId && l.kind === "tile" && !l.locked) ?? s.map.layers.find((l) => l.mapId === mapId && !l.locked);
        return { ...s, activeMapId: mapId, activeMapLayerId: firstLayer?.id ?? s.activeMapLayerId, selected: { kind: "map", mapId } };
      });
    },
    setActiveIssue(issueId: Id) {
      setState((s) => ({ ...s, activeIssueId: issueId, selected: { kind: "issue", issueId } }));
    },
    setActiveTilesetTile(tile: string) {
      setState((s) => ({ ...s, activeTilesetTile: tile, activeMapBrush: makeSingleTileBrush(tile) }));
    },
    setActiveMapBrush(brush: MapBrush) {
      setState((s) => ({ ...s, activeMapBrush: brush, activeTilesetTile: brush.cells[0]?.tile ?? s.activeTilesetTile }));
    },
    setActiveMapLayer(layerId: Id) {
      setState((s) => ({ ...s, activeMapLayerId: layerId }));
    },
    setActiveMapTool(tool: MapTool) {
      setState((s) => ({ ...s, activeMapTool: tool }));
    },
    setActiveLocationNode(nodeId: Id) {
      setState((s) => ({ ...s, activeLocationNodeId: nodeId, selected: { kind: "node", nodeId } }));
    },
    setTypeKinds(kinds: TypeFilterState["nodeKinds"]) {
      setState((s) => ({ ...s, filters: { ...s.filters, typeFilter: { ...s.filters.typeFilter, nodeKinds: kinds } } }));
    },
    setRelationshipKinds(kinds: string[]) {
      setState((s) => ({ ...s, filters: { ...s.filters, typeFilter: { ...s.filters.typeFilter, relationshipKinds: kinds } } }));
    },
    setNeighborDepth(depth: TypeFilterState["neighborDepth"]) {
      setState((s) => ({ ...s, filters: { ...s.filters, typeFilter: { ...s.filters.typeFilter, neighborDepth: depth } } }));
    },
    setDimensionFilter(patch: Partial<DimensionFilter>) {
      setState((s) => ({ ...s, filters: { ...s.filters, dimensionFilter: { ...s.filters.dimensionFilter, ...patch } } }));
    },
    search(query: string) {
      setState((s) => {
        const results = searchGraphNodes(s.graph, query, { limit: 32 });
        const scoreByNodeId = Object.fromEntries(results.map((r) => [r.nodeId, r.score]));
        return {
          ...s,
          searchResults: results,
          filters: {
            ...s.filters,
            searchFilter: { ...s.filters.searchFilter, query, mode: "keyword", resultNodeIds: results.map((r) => r.nodeId), scoreByNodeId }
          }
        };
      });
    },
    commit(patches: NarrativePatch[]) {
      if (patches.length === 0) return;
      setState((s) => {
        const before = stateCore(s);
        const patched = applyPatchBundle({ ...s, patches: [...s.patches, ...patches] }, patches);
        return {
          ...patched,
          history: {
            past: [...s.history.past, before].slice(-80),
            future: []
          }
        };
      });
    },
    undo() {
      setState((s) => {
        const previous = s.history.past.at(-1);
        if (!previous) return s;
        return withHistory(previous, {
          past: s.history.past.slice(0, -1),
          future: [stateCore(s), ...s.history.future].slice(0, 80)
        });
      });
    },
    redo() {
      setState((s) => {
        const next = s.history.future[0];
        if (!next) return s;
        return withHistory(next, {
          past: [...s.history.past, stateCore(s)].slice(-80),
          future: s.history.future.slice(1)
        });
      });
    }
  }), []);

  return { state, actions };
}

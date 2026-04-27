import type { NarrativePatch } from "../types";
import type { StudioDataState } from "../state/useStudioData";

export function applyPatchBundle(state: StudioDataState, patches: NarrativePatch[]): StudioDataState {
  let next = state;
  for (const patch of patches) next = applyOnePatch(next, patch);
  return next;
}

function applyOnePatch(state: StudioDataState, patch: NarrativePatch): StudioDataState {
  switch (patch.kind) {
    case "create_node":
      return { ...state, graph: { ...state.graph, nodes: [...state.graph.nodes, patch.node] }, selected: { kind: "node", nodeId: patch.node.id } };
    case "update_node":
      return { ...state, graph: { ...state.graph, nodes: state.graph.nodes.map((n) => n.id === patch.nodeId ? { ...n, ...patch.patch } : n) } };
    case "update_edge":
      return { ...state, graph: { ...state.graph, edges: state.graph.edges.map((e) => e.id === patch.edgeId ? { ...e, ...patch.patch } : e) } };
    case "update_node_layout":
      return { ...state, graph: { ...state.graph, nodes: state.graph.nodes.map((n) => n.id === patch.nodeId ? { ...n, x: patch.x, y: patch.y } : n) } };
    case "update_map":
      return { ...state, map: { ...state.map, maps: state.map.maps.map((m) => m.id === patch.mapId ? { ...m, ...patch.patch } : m) } };
    case "create_map": {
      const id = `map_new_${Date.now()}`;
      const layers = [
        { id: `${id}_terrain`, mapId: id, title: "地面", kind: "tile" as const, visible: true, locked: false, opacity: 1, order: 0 },
        { id: `${id}_upper`, mapId: id, title: "建筑/装饰", kind: "tile" as const, visible: true, locked: false, opacity: .96, order: 1 },
        { id: `${id}_locations`, mapId: id, title: "故事地点节点", kind: "story" as const, visible: true, locked: false, opacity: 1, order: 2 },
        { id: `${id}_collision`, mapId: id, title: "通行/区域", kind: "region" as const, visible: true, locked: false, opacity: .55, order: 3 }
      ];
      return {
        ...state,
        activeMapId: id,
        activeMapLayerId: `${id}_terrain`,
        selected: { kind: "map", mapId: id },
        map: {
          ...state.map,
          maps: [...state.map.maps, { id, parentId: patch.parentId, title: patch.title, kind: "custom", width: 40, height: 28, gridSize: 32, rpgMakerEngine: "xp" as const }],
          layers: [...state.map.layers, ...layers],
          tiles: { ...state.map.tiles, [id]: [] }
        }
      };
    }
    case "update_map_object":
      return { ...state, map: { ...state.map, objects: state.map.objects.map((o) => o.id === patch.mapObjectId ? { ...o, ...patch.patch } : o) } };
    case "create_map_location_pin": {
      const existing = state.map.objects.find((o) => o.mapId === patch.mapId && o.kind === "location_marker" && o.linkedNodeId === patch.linkedNodeId);
      if (existing) {
        return {
          ...state,
          map: { ...state.map, objects: state.map.objects.map((o) => o.id === existing.id ? { ...o, x: patch.x, y: patch.y, layerId: patch.layerId, title: patch.title, color: patch.color ?? o.color } : o) },
          selected: { kind: "map_object", mapObjectId: existing.id }
        };
      }
      const id = `loc_pin_${Date.now()}`;
      return {
        ...state,
        map: { ...state.map, objects: [...state.map.objects, { id, mapId: patch.mapId, layerId: patch.layerId, title: patch.title, x: patch.x, y: patch.y, width: 2, height: 1, kind: "location_marker", color: patch.color ?? "#22c55e", linkedNodeId: patch.linkedNodeId }] },
        selected: { kind: "map_object", mapObjectId: id }
      };
    }
    case "update_tile": {
      const prev = state.map.tiles[patch.mapId] ?? [];
      const filtered = prev.filter((t) => !(t.layerId === patch.layerId && t.x === patch.x && t.y === patch.y));
      return { ...state, map: { ...state.map, tiles: { ...state.map.tiles, [patch.mapId]: [...filtered, { layerId: patch.layerId, x: patch.x, y: patch.y, tile: patch.tile }] } } };
    }
    case "erase_tile": {
      const prev = state.map.tiles[patch.mapId] ?? [];
      const filtered = prev.filter((t) => !(t.layerId === patch.layerId && t.x === patch.x && t.y === patch.y));
      return { ...state, map: { ...state.map, tiles: { ...state.map.tiles, [patch.mapId]: filtered } } };
    }
    case "update_tiles_bulk": {
      const prev = state.map.tiles[patch.mapId] ?? [];
      const cellKeys = new Set(patch.cells.map((c) => `${patch.layerId}:${c.x}:${c.y}`));
      const filtered = prev.filter((t) => !cellKeys.has(`${t.layerId}:${t.x}:${t.y}`));
      const nextCells = patch.cells.map((c) => ({ layerId: patch.layerId, x: c.x, y: c.y, tile: c.tile }));
      return { ...state, map: { ...state.map, tiles: { ...state.map.tiles, [patch.mapId]: [...filtered, ...nextCells] } } };
    }
    case "erase_tiles_bulk": {
      const prev = state.map.tiles[patch.mapId] ?? [];
      const cellKeys = new Set(patch.cells.map((c) => `${patch.layerId}:${c.x}:${c.y}`));
      const filtered = prev.filter((t) => !cellKeys.has(`${t.layerId}:${t.x}:${t.y}`));
      return { ...state, map: { ...state.map, tiles: { ...state.map.tiles, [patch.mapId]: filtered } } };
    }
    case "update_relationship":
      return { ...state, characters: { ...state.characters, relationships: state.characters.relationships.map((r) => r.id === patch.relationshipId ? { ...r, ...patch.patch } : r) } };
    case "mark_issue_decision":
      return { ...state, review: { ...state.review, issues: state.review.issues.map((i) => i.id === patch.issueId ? { ...i, status: patch.status } : i) } };
    case "apply_fix_proposal":
      return { ...state, review: { ...state.review, issues: state.review.issues.map((i) => i.id === patch.issueId ? { ...i, status: "fixed" } : i) } };
    default:
      return state;
  }
}

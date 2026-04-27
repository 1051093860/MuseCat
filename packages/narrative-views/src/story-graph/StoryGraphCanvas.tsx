"use client";

import { useCallback, useRef, type MutableRefObject } from "react";
import { Container, Graphics } from "pixi.js";
import type { GraphEdge, GraphNode, GraphSnapshot, NarrativeSelection, SearchFilterState, TypeFilterState } from "../core/types";
import { computeGraphVisibility } from "../core/filters/computeGraphVisibility";
import { PixiCanvasHost } from "../pixi/PixiCanvasHost";
import { DESIGN_H, DESIGN_W, clearStage, color, fitContainer, makeText, roundedPanel } from "../pixi/pixiHelpers";

const colorByKind: Record<string, string> = {
  project: "#f8fafc",
  character: "#3b82f6",
  event: "#ef4444",
  location: "#22c55e",
  organization: "#8b5cf6",
  item: "#f59e0b",
  proposition: "#a855f7",
  chapter: "#64748b",
  route: "#14b8a6"
};

const iconByKind: Record<string, string> = {
  project: "书",
  character: "人",
  event: "事",
  location: "地",
  organization: "组",
  item: "物",
  proposition: "命",
  chapter: "章",
  route: "路"
};

type Camera = { x: number; y: number; zoom: number };
type SimNode = { id: string; x: number; y: number; vx: number; vy: number; tx: number; ty: number; depth: number; focus: boolean; background: boolean };
type PanDrag = { type: "pan"; moved: boolean; startX: number; startY: number; cameraX: number; cameraY: number };

type FocusModel = {
  rootNodeId: string;
  centerNodeId: string;
  depths: Record<string, number>;
  focusedNodeIds: Set<string>;
  backgroundNodeIds: Set<string>;
  edgeGroupIds: Set<string>;
};

type EdgeGroup = {
  id: string;
  source: string;
  target: string;
  edges: GraphEdge[];
  labels: string[];
  statuses: Set<string>;
  maxStrength: number;
};

export function StoryGraphCanvas({
  graph,
  selected,
  typeFilter,
  searchFilter,
  onSelect
}: {
  graph: GraphSnapshot;
  selected: NarrativeSelection;
  typeFilter: TypeFilterState;
  searchFilter: SearchFilterState;
  onSelect: (s: NarrativeSelection) => void;
}) {
  const rootRef = useRef<Container | null>(null);
  const cameraRef = useRef<Camera>({ x: 0, y: 0, zoom: 1 });
  const dragRef = useRef<PanDrag | null>(null);
  const simRef = useRef<Record<string, SimNode>>({});
  const frameRef = useRef(0);
  const animatingRef = useRef(false);
  const latestRef = useRef({ graph, selected, typeFilter, searchFilter, onSelect });
  latestRef.current = { graph, selected, typeFilter, searchFilter, onSelect };

  const render = useCallback((app: import("pixi.js").Application) => {
    const root = rootRef.current;
    if (!root) return;
    const latest = latestRef.current;

    const selectImmediately = (selection: NarrativeSelection) => {
      // React state will update asynchronously. Keep a local optimistic selection so
      // the canvas highlights immediately even while the layout animation is running.
      latestRef.current = { ...latestRef.current, selected: selection };
      latest.onSelect(selection);
      frameRef.current = Math.max(frameRef.current, 45);
      animatingRef.current = true;
      requestAnimationFrame(() => render(app));
    };

    const moved = stepSimulation(latest.graph, latest.selected, latest.typeFilter, latest.searchFilter, simRef);
    clearStage(root);
    fitContainer(root, app.renderer.width, app.renderer.height);
    drawGraph({
      app,
      root,
      graph: latest.graph,
      selected: latest.selected,
      typeFilter: latest.typeFilter,
      searchFilter: latest.searchFilter,
      onSelect: selectImmediately,
      camera: cameraRef.current,
      dragRef,
      simRef
    });
    if (!moved || frameRef.current <= 0) animatingRef.current = false;
  }, []);

  const requestAnimation = useCallback((frames = 90) => {
    frameRef.current = Math.max(frameRef.current, frames);
    animatingRef.current = true;
  }, []);

  const onReady = useCallback((app: import("pixi.js").Application) => {
    const root = new Container();
    rootRef.current = root;
    app.stage.addChild(root);

    const tick = () => {
      if (!animatingRef.current && frameRef.current <= 0 && !dragRef.current) return;
      frameRef.current = Math.max(0, frameRef.current - 1);
      render(app);
    };

    const wheelHandler = (ev: WheelEvent) => {
      ev.preventDefault();
      const camera = cameraRef.current;
      const factor = ev.deltaY > 0 ? 0.9 : 1.1;
      camera.zoom = Math.max(0.34, Math.min(2.6, camera.zoom * factor));
      render(app);
    };

    app.canvas.addEventListener("wheel", wheelHandler, { passive: false });
    app.stage.on("nv:resize", () => render(app));
    app.ticker.add(tick);
    requestAnimation(120);
    render(app);

    return () => {
      app.ticker.remove(tick);
      app.canvas.removeEventListener("wheel", wheelHandler);
      root.destroy({ children: true });
      rootRef.current = null;
    };
  }, [render, requestAnimation]);

  const onUpdate = useCallback((app: import("pixi.js").Application) => {
    ensureSimNodes(graph, simRef);
    requestAnimation(120);
    render(app);
  }, [graph, selected, typeFilter, searchFilter, render, requestAnimation]);

  return <PixiCanvasHost className="nv-pixi-host" onReady={onReady} onUpdate={onUpdate} />;
}

function stepSimulation(
  graph: GraphSnapshot,
  selected: NarrativeSelection,
  typeFilter: TypeFilterState,
  searchFilter: SearchFilterState,
  simRef: MutableRefObject<Record<string, SimNode>>
): boolean {
  ensureSimNodes(graph, simRef);
  const maxDepth = (typeFilter.neighborDepth ?? 2) as 1 | 2 | 3;
  const focus = computeFocusModel(graph, selected, maxDepth);
  const targets = computeHierarchicalTargets(graph, focus, maxDepth, searchFilter);
  const sim = simRef.current;

  for (const node of graph.nodes) {
    const s = sim[node.id];
    if (!s) continue;
    s.depth = focus.depths[node.id] ?? 99;
    s.focus = focus.focusedNodeIds.has(node.id);
    s.background = !s.focus;
    const t = targets[node.id];
    if (t) { s.tx = t.x; s.ty = t.y; }
  }

  const focusNodes = graph.nodes.map((n) => sim[n.id]).filter((n): n is SimNode => Boolean(n && n.focus));
  const allNodes = graph.nodes.map((n) => sim[n.id]).filter((n): n is SimNode => Boolean(n));

  // Repulsion only among focused nodes; background nodes are low-detail context and stay cheap.
  for (let i = 0; i < focusNodes.length; i++) {
    const a = focusNodes[i];
    for (let j = i + 1; j < focusNodes.length; j++) {
      const b = focusNodes[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d2 = Math.max(110, dx * dx + dy * dy);
      const d = Math.sqrt(d2);
      const force = Math.min(2.4, 3200 / d2);
      const fx = (dx / d) * force;
      const fy = (dy / d) * force;
      a.vx += fx; a.vy += fy;
      b.vx -= fx; b.vy -= fy;
    }
  }

  // One spring per pair, not one spring per parallel edge.
  for (const group of groupEdges(graph.edges).values()) {
    if (!focus.edgeGroupIds.has(group.id)) continue;
    const a = sim[group.source];
    const b = sim[group.target];
    if (!a || !b || !a.focus || !b.focus) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    const wanted = 150 + Math.max(a.depth, b.depth) * 50;
    const f = (d - wanted) * 0.0024;
    const fx = (dx / d) * f;
    const fy = (dy / d) * f;
    a.vx += fx; a.vy += fy;
    b.vx -= fx; b.vy -= fy;
  }

  let maxMove = 0;
  for (const node of allNodes) {
    const spring = node.focus ? 0.028 : 0.075;
    const damping = node.focus ? 0.82 : 0.74;
    node.vx += (node.tx - node.x) * spring;
    node.vy += (node.ty - node.y) * spring;
    node.vx *= damping;
    node.vy *= damping;
    node.x += node.vx;
    node.y += node.vy;
    maxMove = Math.max(maxMove, Math.abs(node.vx) + Math.abs(node.vy) + Math.abs(node.tx - node.x) * 0.002 + Math.abs(node.ty - node.y) * 0.002);
  }
  return maxMove > 0.08;
}

function ensureSimNodes(graph: GraphSnapshot, simRef: MutableRefObject<Record<string, SimNode>>) {
  const sim = simRef.current;
  const live = new Set(graph.nodes.map((n) => n.id));
  for (const node of graph.nodes) {
    if (!sim[node.id]) {
      sim[node.id] = { id: node.id, x: node.x, y: node.y, vx: 0, vy: 0, tx: node.x, ty: node.y, depth: 99, focus: false, background: true };
    }
  }
  for (const id of Object.keys(sim)) if (!live.has(id)) delete sim[id];
}

function findRootNode(graph: GraphSnapshot): GraphNode {
  return graph.nodes.find((n) => n.kind === "project")
    ?? graph.nodes.find((n) => n.tags.includes("root") || n.title.includes("小说") || n.title.includes("项目"))
    ?? [...graph.nodes].sort((a, b) => b.importance - a.importance)[0]
    ?? graph.nodes[0];
}

function computeFocusModel(graph: GraphSnapshot, selected: NarrativeSelection, maxDepth: number): FocusModel {
  const root = findRootNode(graph);
  const centerNodeId = selected.kind === "node" ? selected.nodeId : root.id;
  const depths: Record<string, number> = {};
  const focusedNodeIds = new Set<string>();
  const backgroundNodeIds = new Set<string>();
  const edgeGroupIds = new Set<string>();

  const adjacency = new Map<string, string[]>();
  for (const n of graph.nodes) adjacency.set(n.id, []);
  for (const e of graph.edges) {
    adjacency.get(e.source)?.push(e.target);
    adjacency.get(e.target)?.push(e.source);
  }

  const queue: Array<{ id: string; depth: number }> = [{ id: centerNodeId, depth: 0 }];
  depths[centerNodeId] = 0;
  while (queue.length > 0) {
    const item = queue.shift()!;
    if (item.depth <= maxDepth) focusedNodeIds.add(item.id);
    if (item.depth >= maxDepth) continue;
    for (const next of adjacency.get(item.id) ?? []) {
      if (depths[next] === undefined || depths[next] > item.depth + 1) {
        depths[next] = item.depth + 1;
        queue.push({ id: next, depth: item.depth + 1 });
      }
    }
  }

  for (const n of graph.nodes) if (!focusedNodeIds.has(n.id)) backgroundNodeIds.add(n.id);

  for (const group of groupEdges(graph.edges).values()) {
    if (focusedNodeIds.has(group.source) && focusedNodeIds.has(group.target)) edgeGroupIds.add(group.id);
  }

  return { rootNodeId: root.id, centerNodeId, depths, focusedNodeIds, backgroundNodeIds, edgeGroupIds };
}

function computeHierarchicalTargets(graph: GraphSnapshot, focus: FocusModel, maxDepth: number, searchFilter: SearchFilterState): Record<string, { x: number; y: number }> {
  const targets: Record<string, { x: number; y: number }> = {};
  targets[focus.centerNodeId] = { x: DESIGN_W / 2, y: DESIGN_H / 2 };

  for (let depth = 1; depth <= maxDepth; depth++) {
    const nodes = graph.nodes.filter((n) => focus.depths[n.id] === depth && focus.focusedNodeIds.has(n.id));
    nodes.sort((a, b) => {
      const sa = searchFilter.scoreByNodeId[a.id] ?? 0;
      const sb = searchFilter.scoreByNodeId[b.id] ?? 0;
      return sb - sa || b.importance - a.importance || a.title.localeCompare(b.title);
    });
    const radius = 165 + (depth - 1) * 170;
    const offset = -Math.PI / 2 + (depth % 2) * (Math.PI / Math.max(6, nodes.length));
    nodes.forEach((n, i) => {
      const angle = offset + (i / Math.max(1, nodes.length)) * Math.PI * 2;
      targets[n.id] = { x: DESIGN_W / 2 + Math.cos(angle) * radius, y: DESIGN_H / 2 + Math.sin(angle) * radius };
    });
  }

  // Everything outside the focus depth remains visible as the lowest-detail back layer.
  // It is not hidden; it is placed around the focused structure as small context dots.
  const background = graph.nodes.filter((n) => focus.backgroundNodeIds.has(n.id));
  background.sort((a, b) => b.importance - a.importance || a.title.localeCompare(b.title));
  const columns = Math.max(6, Math.ceil(Math.sqrt(background.length || 1)));
  const startX = 88;
  const startY = DESIGN_H - 150;
  const gapX = Math.min(72, (DESIGN_W - 176) / Math.max(1, columns - 1));
  const gapY = 34;
  background.forEach((n, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const x = startX + col * gapX + (row % 2) * 18;
    const y = startY + row * gapY;
    targets[n.id] = { x, y };
  });
  return targets;
}

function groupEdges(edges: GraphEdge[]): Map<string, EdgeGroup> {
  const map = new Map<string, EdgeGroup>();
  for (const edge of edges) {
    const a = edge.source;
    const b = edge.target;
    const key = a < b ? `${a}__${b}` : `${b}__${a}`;
    let group = map.get(key);
    if (!group) {
      group = { id: key, source: edge.source, target: edge.target, edges: [], labels: [], statuses: new Set(), maxStrength: 1 };
      map.set(key, group);
    }
    group.edges.push(edge);
    if (edge.label && !group.labels.includes(edge.label)) group.labels.push(edge.label);
    if (edge.status) group.statuses.add(edge.status);
    group.maxStrength = Math.max(group.maxStrength, edge.strength ?? 1);
  }
  return map;
}

function drawGraph(args: {
  app: import("pixi.js").Application;
  root: Container;
  graph: GraphSnapshot;
  selected: NarrativeSelection;
  typeFilter: TypeFilterState;
  searchFilter: SearchFilterState;
  onSelect: (s: NarrativeSelection) => void;
  camera: Camera;
  dragRef: MutableRefObject<PanDrag | null>;
  simRef: MutableRefObject<Record<string, SimNode>>;
}) {
  const { root, graph, selected, typeFilter, searchFilter, onSelect, camera, dragRef, simRef } = args;
  const visibility = computeGraphVisibility(graph, typeFilter, searchFilter);
  const maxDepth = (typeFilter.neighborDepth ?? 2) as 1 | 2 | 3;
  const focus = computeFocusModel(graph, selected, maxDepth);
  const pulse = (Math.sin(performance.now() / 260) + 1) / 2;
  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));

  const bg = new Graphics();
  bg.rect(0, 0, DESIGN_W, DESIGN_H).fill({ color: 0x07101a, alpha: 1 });
  bg.eventMode = "static";
  bg.cursor = dragRef.current ? "grabbing" : "grab";
  root.addChild(bg);

  const glow = new Graphics();
  glow.circle(DESIGN_W / 2, DESIGN_H * 0.46, 280 + pulse * 20).fill({ color: 0x1e40af, alpha: 0.035 + pulse * 0.015 });
  root.addChild(glow);

  const world = new Container();
  world.position.set(camera.x, camera.y);
  world.scale.set(camera.zoom);
  root.addChild(world);

  bg.on("pointerdown", (ev) => {
    const g = (ev as any).global;
    dragRef.current = { type: "pan", moved: false, startX: g.x, startY: g.y, cameraX: camera.x, cameraY: camera.y };
  });
  bg.on("pointermove", (ev) => {
    const drag = dragRef.current;
    if (!drag) return;
    const g = (ev as any).global;
    const scale = root.scale.x || 1;
    const dx = (g.x - drag.startX) / scale;
    const dy = (g.y - drag.startY) / scale;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    camera.x = drag.cameraX + dx;
    camera.y = drag.cameraY + dy;
  });
  bg.on("pointerup", () => finishPan(dragRef, onSelect));
  bg.on("pointerupoutside", () => finishPan(dragRef, onSelect));

  drawHierarchyRings(world, focus, maxDepth, pulse, nodeById);

  // Background context nodes first: lowest-detail back layer, never hidden merely by focus depth.
  for (const node of graph.nodes) {
    const sim = simRef.current[node.id];
    if (!sim || !sim.background) continue;
    drawBackgroundNode(world, node, sim, searchFilter, onSelect);
  }

  // One visual edge per unordered node pair. Multi-relationship pairs are summarized in one line.
  for (const group of groupEdges(graph.edges).values()) {
    const s = simRef.current[group.source];
    const t = simRef.current[group.target];
    if (!s || !t) continue;
    const bothFocused = focus.focusedNodeIds.has(group.source) && focus.focusedNodeIds.has(group.target);
    if (!bothFocused) continue;
    const stateA = visibility.nodes[group.source];
    const stateB = visibility.nodes[group.target];
    if (stateA === "hidden" || stateB === "hidden") continue;
    const selectedEdge = selected.kind === "edge" && group.edges.some((e) => e.id === selected.edgeId);
    const touchesCenter = group.source === focus.centerNodeId || group.target === focus.centerNodeId;
    const alpha = selectedEdge ? 1 : touchesCenter ? 0.72 : 0.38;
    const edgeColor = group.statuses.has("historical") ? 0x94a3b8 : selectedEdge ? 0xfbbf24 : touchesCenter ? 0x60a5fa : 0x475569;
    const g = new Graphics();
    if (group.statuses.has("historical")) {
      drawDashedLine(g, s.x, s.y, t.x, t.y, 10, 7, edgeColor, selectedEdge ? 3 : 1.4, alpha);
    } else {
      g.moveTo(s.x, s.y).lineTo(t.x, t.y).stroke({ color: edgeColor, width: selectedEdge ? 3.4 + pulse : touchesCenter ? 2.2 : 1.1, alpha });
    }
    drawArrow(g, s.x, s.y, t.x, t.y, edgeColor, alpha);
    g.eventMode = "static";
    g.cursor = "pointer";
    g.on("pointerdown", (ev) => { ev.stopPropagation(); onSelect({ kind: "edge", edgeId: group.edges[0].id }); });
    world.addChild(g);

    const depth = Math.min(focus.depths[group.source] ?? 9, focus.depths[group.target] ?? 9);
    if (selectedEdge || depth <= 1 || group.edges.length > 1) {
      const labelText = compactEdgeLabel(group);
      const label = makeText(labelText, (s.x + t.x) / 2, (s.y + t.y) / 2 - 16, { size: 11, color: selectedEdge ? 0xfbbf24 : 0x94a3b8, align: "center" });
      world.addChild(label);
    }
  }

  // Focused nodes are above all background context.
  for (const node of graph.nodes) {
    const sim = simRef.current[node.id];
    if (!sim || !sim.focus) continue;
    const state = visibility.nodes[node.id];
    if (state === "hidden") continue;
    const selectedNode = selected.kind === "node" && selected.nodeId === node.id;
    const depth = focus.depths[node.id] ?? 99;
    const issue = graph.issues.some((i) => i.nodeIds.includes(node.id));
    const alpha = selectedNode ? 1 : Math.max(0.36, 0.92 - depth * 0.2);
    drawFocusedNode({ world, node, sim, selectedNode, depth, issue, alpha, pulse, searchFilter, onSelect });
  }

  drawOverlay(root, selected, focus, maxDepth, graph, nodeById);
  drawMiniMap(root, camera);
}

function compactEdgeLabel(group: EdgeGroup) {
  const labels = group.labels.length ? group.labels : [group.edges[0]?.kind ?? "关系"];
  if (group.edges.length <= 1) return labels[0];
  return `${labels.slice(0, 2).join(" / ")} +${group.edges.length}`;
}

function drawBackgroundNode(world: Container, node: GraphNode, sim: SimNode, searchFilter: SearchFilterState, onSelect: (s: NarrativeSelection) => void) {
  const c = color(colorByKind[node.kind], 0x64748b);
  const score = searchFilter.scoreByNodeId[node.id];
  const g = new Container();
  g.position.set(sim.x, sim.y);
  g.eventMode = "static";
  g.cursor = "pointer";
  g.on("pointerdown", (ev) => { ev.stopPropagation(); onSelect({ kind: "node", nodeId: node.id }); });
  g.alpha = score ? 0.72 : 0.23;
  const dot = new Graphics();
  dot.circle(0, 0, 7 + Math.min(3, node.importance)).fill({ color: score ? 0xfacc15 : c, alpha: 0.92 }).stroke({ color: 0x0f172a, width: 1.2, alpha: 0.85 });
  g.addChild(dot);
  if (score) g.addChild(makeText(String(score), 14, -8, { size: 9, color: 0xfacc15 }));
  world.addChild(g);
}

function drawFocusedNode(args: {
  world: Container;
  node: GraphNode;
  sim: SimNode;
  selectedNode: boolean;
  depth: number;
  issue: boolean;
  alpha: number;
  pulse: number;
  searchFilter: SearchFilterState;
  onSelect: (s: NarrativeSelection) => void;
}) {
  const { world, node, sim, selectedNode, depth, issue, alpha, pulse, searchFilter, onSelect } = args;
  const c = color(colorByKind[node.kind], 0x64748b);
  const detail = selectedNode || depth === 0 ? "selected" : depth === 1 ? "neighbour" : depth === 2 ? "compact" : "dot";
  const w = detail === "selected" ? 220 : detail === "neighbour" ? 158 : detail === "compact" ? 116 : 34;
  const h = detail === "selected" ? 88 : detail === "neighbour" ? 52 : detail === "compact" ? 38 : 34;
  const group = new Container();
  group.position.set(sim.x - w / 2, sim.y - h / 2);
  group.alpha = alpha;
  group.eventMode = "static";
  group.cursor = "pointer";

  group.on("pointerdown", (ev) => {
    ev.stopPropagation();
    onSelect({ kind: "node", nodeId: node.id });
  });

  if (detail === "dot") {
    const dot = new Graphics();
    dot.circle(w / 2, h / 2, 12 + node.importance * 0.7).fill({ color: c, alpha: 0.9 }).stroke({ color: 0x1e293b, width: 2 });
    group.addChild(dot);
    world.addChild(group);
    return;
  }

  const card = roundedPanel(0, 0, w, h, selectedNode ? 16 : 12, 0x111827, selectedNode ? 0x60a5fa : c, selectedNode ? 3 : 1.35, selectedNode ? 0.98 : 0.92);
  group.addChild(card);
  if (selectedNode || depth === 0) {
    const ring = new Graphics();
    ring.roundRect(-7 - pulse * 2, -7 - pulse * 2, w + 14 + pulse * 4, h + 14 + pulse * 4, 22).stroke({ color: 0x60a5fa, width: 2.2, alpha: 0.32 + pulse * 0.32 });
    group.addChild(ring);
  }

  const ico = new Graphics();
  ico.circle(24, 24, 14).fill({ color: c });
  group.addChild(ico);
  group.addChild(makeText(iconByKind[node.kind] ?? "•", 24, 15, { size: 12, color: 0xffffff, weight: "700", align: "center" }));
  group.addChild(makeText(node.shortTitle ?? node.title, 46, 8, { size: selectedNode ? 15 : 13, color: 0xe5eefb, weight: "700" }));

  if (detail === "selected") {
    group.addChild(makeText(node.subtitle ?? node.kind, 46, 29, { size: 11, color: 0x93c5fd }));
    group.addChild(makeText((node.summary ?? "").slice(0, 38), 14, 53, { size: 11, color: 0x94a3b8 }));
    group.addChild(makeText(`重要性 ${node.importance} · ${node.status}`, 14, 69, { size: 10, color: 0xcbd5e1 }));
  } else {
    group.addChild(makeText(`L${depth} · ${node.tags.slice(0, 1).join(" · ")} · ${node.importance}`, 46, 29, { size: 10, color: 0x94a3b8 }));
  }

  if (issue) {
    const issueDot = new Graphics();
    issueDot.circle(w - 13, 13, 8).fill({ color: 0xef4444 });
    group.addChild(issueDot);
    group.addChild(makeText("!", w - 13, 5, { size: 12, color: 0xffffff, weight: "700", align: "center" }));
  }
  const score = searchFilter.scoreByNodeId[node.id];
  if (score) group.addChild(makeText(String(score), w - 20, h - 19, { size: 10, color: 0xfacc15 }));
  world.addChild(group);
}

function finishPan(dragRef: MutableRefObject<PanDrag | null>, onSelect: (s: NarrativeSelection) => void) {
  const drag = dragRef.current;
  if (!drag) return;
  dragRef.current = null;
  if (!drag.moved) onSelect({ kind: "empty" });
}

function drawHierarchyRings(world: Container, focus: FocusModel, maxDepth: number, pulse: number, nodeById: Map<string, GraphNode>) {
  for (let d = 1; d <= maxDepth; d++) {
    const ring = new Graphics();
    const r = 165 + (d - 1) * 170;
    ring.circle(DESIGN_W / 2, DESIGN_H / 2, r).stroke({ color: d === 1 ? 0x2563eb : 0x334155, width: 1, alpha: 0.2 + (d === 1 ? pulse * 0.05 : 0) });
    world.addChild(ring);
    world.addChild(makeText(`邻居 L${d}`, DESIGN_W / 2 + r - 42, DESIGN_H / 2 - 10, { size: 10, color: 0x64748b }));
  }
  world.addChild(makeText(`中心：${nodeById.get(focus.centerNodeId)?.shortTitle ?? focus.centerNodeId}`, DESIGN_W / 2, DESIGN_H / 2 - 126, { size: 11, color: 0x64748b, align: "center" }));
}

function drawOverlay(root: Container, selected: NarrativeSelection, focus: FocusModel, depth: number, graph: GraphSnapshot, nodeById: Map<string, GraphNode>) {
  const panel = roundedPanel(16, 16, 318, 88, 10, 0x0f172a, 0x263244, 1, 0.82);
  root.addChild(panel);
  const title = selected.kind === "node" ? `聚焦：${nodeById.get(selected.nodeId)?.title ?? selected.nodeId}` : selected.kind === "edge" ? "已选中关系" : `根节点：${nodeById.get(focus.rootNodeId)?.title ?? "项目节点"}`;
  root.addChild(makeText(title, 30, 27, { size: 13, color: 0xe2e8f0, weight: "700" }));
  root.addChild(makeText(`焦点 ${focus.focusedNodeIds.size}/${graph.nodes.length} · 其它节点作为最次级背景层保留`, 30, 49, { size: 11, color: 0x94a3b8 }));
  root.addChild(makeText(`关系按节点对聚合显示：多关系只画一条边 · 深度 ${depth}`, 30, 68, { size: 10, color: 0x64748b }));
}

function drawArrow(g: Graphics, x1: number, y1: number, x2: number, y2: number, c: number, alpha: number) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const len = 10;
  const px = x2 - Math.cos(a) * 40;
  const py = y2 - Math.sin(a) * 26;
  g.moveTo(px, py)
    .lineTo(px - Math.cos(a - 0.55) * len, py - Math.sin(a - 0.55) * len)
    .moveTo(px, py)
    .lineTo(px - Math.cos(a + 0.55) * len, py - Math.sin(a + 0.55) * len)
    .stroke({ color: c, width: 1.5, alpha });
}

function drawDashedLine(g: Graphics, x1: number, y1: number, x2: number, y2: number, dash: number, gap: number, c: number, width: number, alpha: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  const ux = dx / dist;
  const uy = dy / dist;
  let travelled = 0;
  while (travelled < dist) {
    const start = travelled;
    const end = Math.min(dist, travelled + dash);
    g.moveTo(x1 + ux * start, y1 + uy * start).lineTo(x1 + ux * end, y1 + uy * end).stroke({ color: c, width, alpha });
    travelled += dash + gap;
  }
}

function drawMiniMap(root: Container, camera: Camera) {
  const box = roundedPanel(DESIGN_W - 184, DESIGN_H - 132, 166, 114, 8, 0x0f172a, 0x334155, 1, 0.82);
  root.addChild(box);
  const view = new Graphics();
  const vx = DESIGN_W - 134 + camera.x * 0.03;
  const vy = DESIGN_H - 98 + camera.y * 0.03;
  view.rect(vx, vy, 58 / camera.zoom, 42 / camera.zoom).stroke({ color: 0xf59e0b, width: 1.5 });
  root.addChild(view);
  root.addChild(makeText("滚轮缩放 · 拖动画布 · 点击聚焦", DESIGN_W - 101, DESIGN_H - 35, { size: 10, color: 0x94a3b8, align: "center" }));
}

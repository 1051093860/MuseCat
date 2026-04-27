"use client";
import { WorkspaceNav, WorkspaceShell } from "../shell/WorkspaceShell";
import { SearchBox } from "../controls/SearchBox";
import { ScopeAxisPanel } from "../controls/ScopeAxisPanel";
import { EmptyInspector } from "../inspector/NodeInspector";
import { SelectFieldRow, TextFieldRow, TextareaRow } from "../inspector/FieldRows";
import { useStudioData } from "../core/state/useStudioData";
import type { GraphNode, MapObject, MapTool, NarrativePatch } from "../core/types";
import { MapCanvas } from "./MapCanvas";
import { MapTreePanel } from "./MapTreePanel";
import { TilesetPanel } from "./TilesetPanel";
import { useEffect, useState } from "react";

function MapToolPanel({ active, onChange, onUndo, onRedo, canUndo, canRedo }: { active: MapTool; onChange: (tool: MapTool) => void; onUndo: () => void; onRedo: () => void; canUndo: boolean; canRedo: boolean }) {
  const tileTools: Array<{ id: MapTool; label: string; hint: string }> = [
    { id: "paint", label: "铅笔", hint: "拖动连续绘制；一笔提交为一次 undo" },
    { id: "rectangle", label: "矩形", hint: "拖出矩形铺满当前 brush" },
    { id: "fill", label: "填充", hint: "填充同一图块连通区域" },
    { id: "erase", label: "橡皮", hint: "擦除当前图层" },
    { id: "eyedropper", label: "吸管", hint: "从地图拾取图块；右键也可临时吸管" }
  ];
  const utilityTools: Array<{ id: MapTool; label: string; hint: string }> = [
    { id: "select", label: "选择", hint: "选择/移动地图上的地点节点" },
    { id: "location", label: "地点", hint: "把当前故事图地点节点放到地图上" },
    { id: "pan", label: "平移", hint: "拖动画布；中键也可以平移" }
  ];
  return <div className="nv-section nv-map-tool-panel">
    <div className="nv-section-title"><span>编辑模式</span><span className="nv-pill">RPG-like</span></div>
    <div className="nv-mode-row">
      <button className={`nv-button ${["paint", "rectangle", "fill", "erase", "eyedropper"].includes(active) ? "nv-button-primary" : ""}`} onClick={() => onChange("paint")}>Tile</button>
      <button className={`nv-button ${["select", "location"].includes(active) ? "nv-button-primary" : ""}`} onClick={() => onChange("location")}>Location</button>
      <button className={`nv-button ${active === "region" ? "nv-button-primary" : ""}`} onClick={() => onChange("region")}>Region</button>
    </div>
    <div className="nv-tool-grid nv-tool-grid-wide">{tileTools.map((t) => <button key={t.id} className={`nv-button ${active === t.id ? "nv-button-primary" : ""}`} title={t.hint} onClick={() => onChange(t.id)}>{t.label}</button>)}</div>
    <div className="nv-tool-grid nv-tool-grid-wide">{utilityTools.map((t) => <button key={t.id} className={`nv-button ${active === t.id ? "nv-button-primary" : ""}`} title={t.hint} onClick={() => onChange(t.id)}>{t.label}</button>)}</div>
    <div className="nv-undo-row"><button className="nv-button" disabled={!canUndo} onClick={onUndo}>Undo</button><button className="nv-button" disabled={!canRedo} onClick={onRedo}>Redo</button></div>
    <p className="nv-help">左键绘制；右键吸管；中键/平移工具移动视图；滚轮缩放。事件系统已移除，地图上只放故事图里的地点节点。</p>
  </div>;
}

function LocationNodePanel({ nodes, placedNodeIds, activeNodeId, onSelect }: { nodes: GraphNode[]; placedNodeIds: Set<string>; activeNodeId: string; onSelect: (nodeId: string) => void }) {
  return <div className="nv-section nv-location-node-panel">
    <div className="nv-section-title"><span>故事图地点节点</span><span className="nv-pill">{nodes.length}</span></div>
    <div className="nv-list nv-location-node-list">
      {nodes.map((n) => <div className={`nv-list-row ${activeNodeId === n.id ? "active" : ""}`} key={n.id} onClick={() => onSelect(n.id)}>
        <span>{placedNodeIds.has(n.id) ? "📍" : "○"} {n.shortTitle ?? n.title}</span>
        <small>{n.status}</small>
      </div>)}
    </div>
    <p className="nv-help">选中一个地点节点，再切到“地点”工具，点击地图即可放置；再次放置同一节点会移动已有标记。</p>
  </div>;
}

function MapLayerPanel({ layers, activeLayerId, onSelect }: { layers: ReturnType<typeof useStudioData>["state"]["map"]["layers"]; activeLayerId: string; onSelect: (id: string) => void }) {
  return <div className="nv-panel"><h4>图层</h4><div className="nv-list">{layers.map((l) => <div className={`nv-list-row ${activeLayerId === l.id ? "active" : ""}`} key={l.id} onClick={() => !l.locked && onSelect(l.id)}><span>{l.visible ? "👁" : "◌"} {l.locked ? "🔒" : ""} {l.title}</span><small>{l.kind} · {Math.round(l.opacity * 100)}%</small></div>)}</div></div>;
}

function MapLocationInspector({ object, node, onCommit }: { object?: MapObject; node?: GraphNode; onCommit: (p: NarrativePatch[]) => void }) {
  const [draft, setDraft] = useState(object);
  useEffect(() => setDraft(object), [object]);
  if (!object || !draft) return <EmptyInspector title="地点节点" text="选择地图上的地点节点，或从左侧故事图地点列表放置一个节点。" />;
  return <div>
    <div className="nv-tabs"><div className="nv-tab active">地点</div><div className="nv-tab">故事绑定</div></div>
    <div className="nv-form">
      <h3>{object.title}</h3>
      <span className="nv-pill">故事图节点：{node?.id ?? object.linkedNodeId ?? "未绑定"}</span>
      {node?.summary ? <p className="nv-help-text">{node.summary}</p> : null}
      <TextFieldRow label="显示名称" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
      <TextFieldRow label="X" value={String(draft.x)} onChange={(v) => setDraft({ ...draft, x: Number(v) || 0 })} />
      <TextFieldRow label="Y" value={String(draft.y)} onChange={(v) => setDraft({ ...draft, y: Number(v) || 0 })} />
      <TextFieldRow label="宽" value={String(draft.width)} onChange={(v) => setDraft({ ...draft, width: Math.max(1, Number(v) || 1) })} />
      <TextFieldRow label="高" value={String(draft.height)} onChange={(v) => setDraft({ ...draft, height: Math.max(1, Number(v) || 1) })} />
      <TextFieldRow label="绑定地点节点 ID" value={draft.linkedNodeId ?? ""} onChange={(v) => setDraft({ ...draft, linkedNodeId: v })} />
      <TextareaRow label="备注" value={draft.note ?? ""} onChange={(v) => setDraft({ ...draft, note: v })} />
    </div>
    <div className="nv-actions"><button className="nv-button nv-button-primary" onClick={() => onCommit([{ kind: "update_map_object", mapObjectId: object.id, patch: { title: draft.title, x: draft.x, y: draft.y, width: draft.width, height: draft.height, linkedNodeId: draft.linkedNodeId, note: draft.note } }])}>保存地点</button></div>
  </div>;
}

function MapInspector({ activeMap, onCommit }: { activeMap?: ReturnType<typeof useStudioData>["state"]["map"]["maps"][number]; onCommit: (p: NarrativePatch[]) => void }) {
  const [title, setTitle] = useState(activeMap?.title ?? "");
  const [engine, setEngine] = useState<string>(activeMap?.rpgMakerEngine ?? "xp");
  useEffect(() => { setTitle(activeMap?.title ?? ""); setEngine(activeMap?.rpgMakerEngine ?? "xp"); }, [activeMap]);
  if (!activeMap) return <EmptyInspector title="地图" text="选择一张地图。" />;
  return <div><div className="nv-tabs"><div className="nv-tab active">地图</div><div className="nv-tab">图块</div></div><div className="nv-form"><h3>{activeMap.title}</h3><TextFieldRow label="名称" value={title} onChange={setTitle} /><SelectFieldRow label="兼容格式" value={engine} onChange={setEngine} options={[{ value: "xp", label: "RPG Maker XP · 32px" }, { value: "vx", label: "RPG Maker VX · 32px" }, { value: "vxa", label: "RPG Maker VX Ace · 32px" }, { value: "mv", label: "RPG Maker MV · 48px" }, { value: "mz", label: "RPG Maker MZ · 48px" }]} /><div className="nv-help">默认使用用户提供的 MageCity 256×1450 图块表，按 32×32 网格切成 XP 风格 palette。事件系统已移除，地图用于空间编辑与地点节点定位。</div></div><div className="nv-actions"><button className="nv-button nv-button-primary" onClick={() => onCommit([{ kind: "update_map", mapId: activeMap.id, patch: { title, rpgMakerEngine: engine as any } }])}>保存地图设置</button></div></div>;
}

export function MapEditorStudio() {
  const { state, actions } = useStudioData();
  const activeMap = state.map.maps.find((m) => m.id === state.activeMapId);
  const selectedObjectId = state.selected.kind === "map_object" ? (state.selected as { kind: "map_object"; mapObjectId: string }).mapObjectId : "";
  const selectedObject = selectedObjectId ? state.map.objects.find((o) => o.id === selectedObjectId) : undefined;
  const selectedObjectNode = selectedObject?.linkedNodeId ? state.graph.nodes.find((n) => n.id === selectedObject.linkedNodeId) : undefined;
  const visibleLayers = state.map.layers.filter((l) => l.mapId === state.activeMapId);
  const editableLayers = visibleLayers.filter((l) => (l.kind === "tile" || l.kind === "region") && !l.locked);
  const activeLayerId = editableLayers.some((l) => l.id === state.activeMapLayerId) ? state.activeMapLayerId : (editableLayers[0]?.id ?? `${state.activeMapId}_terrain`);
  const locationLayerId = visibleLayers.find((l) => l.kind === "story")?.id ?? activeLayerId;
  const regionLayerId = visibleLayers.find((l) => l.kind === "region")?.id ?? activeLayerId;
  const locationNodes = state.graph.nodes.filter((n) => n.kind === "location");
  const activeLocationNode = locationNodes.find((n) => n.id === state.activeLocationNodeId) ?? locationNodes[0];
  const placedNodeIds = new Set(state.map.objects.filter((o) => o.mapId === state.activeMapId && o.kind === "location_marker" && o.linkedNodeId).map((o) => o.linkedNodeId!));

  const chooseTool = (tool: MapTool) => {
    actions.setActiveMapTool(tool);
    if (tool === "region") {
      actions.setActiveMapLayer(regionLayerId);
      if (!state.activeTilesetTile.startsWith("region:")) actions.setActiveTilesetTile("region:1");
    } else if (tool === "location" || tool === "select") {
      actions.setActiveMapLayer(locationLayerId);
    }
  };

  return <WorkspaceShell
    title="地图编辑器（未开放）"
    icon="▦"
    viewName={`未开放 · ${activeMap?.title ?? "地图"}`}
    nav={<WorkspaceNav />}
    search={<SearchBox placeholder="搜索地图、地点节点..." onSearch={actions.search} nodes={state.graph.nodes} results={state.searchResults} onSelectNode={(nodeId) => actions.select({ kind: "node", nodeId })} />}
    leftPanel={<>
      <MapToolPanel active={state.activeMapTool} onChange={chooseTool} onUndo={actions.undo} onRedo={actions.redo} canUndo={state.history.past.length > 0} canRedo={state.history.future.length > 0} />
      <TilesetPanel tilesets={state.map.tilesets} activeTile={state.activeTilesetTile} activeBrush={state.activeMapBrush} onSelect={actions.setActiveTilesetTile} onSelectBrush={actions.setActiveMapBrush} activeEngine={activeMap?.rpgMakerEngine ?? "xp"} />
      <LocationNodePanel nodes={locationNodes} placedNodeIds={placedNodeIds} activeNodeId={activeLocationNode?.id ?? ""} onSelect={(id) => { actions.setActiveLocationNode(id); chooseTool("location"); }} />
      <MapTreePanel maps={state.map.maps} activeMapId={state.activeMapId} onSelect={actions.setActiveMap} onCreateChild={(parentId) => actions.commit([{ kind: "create_map", parentId, title: "新子地图" }])} />
      <ScopeAxisPanel value={state.filters.dimensionFilter} onChange={actions.setDimensionFilter} />
    </>}
    canvas={<MapCanvas
      snapshot={state.map}
      activeMapId={state.activeMapId}
      selected={state.selected}
      activeTile={state.activeTilesetTile}
      activeBrush={state.activeMapBrush}
      activeLayerId={activeLayerId}
      tool={state.activeMapTool}
      onSelectObject={(id) => actions.select({ kind: "map_object", mapObjectId: id })}
      onSelectMap={(id) => actions.select({ kind: "map", mapId: id })}
      onPaintTiles={(cells) => actions.commit([{ kind: "update_tiles_bulk", mapId: state.activeMapId, layerId: activeLayerId, cells }])}
      onEraseTiles={(cells) => actions.commit([{ kind: "erase_tiles_bulk", mapId: state.activeMapId, layerId: activeLayerId, cells }])}
      onPickTile={(tile) => actions.setActiveTilesetTile(tile)}
      onMoveObject={(id, x, y) => actions.commit([{ kind: "update_map_object", mapObjectId: id, patch: { x, y } }])}
      onCreateLocation={(x, y) => {
        if (!activeLocationNode) return;
        actions.commit([{ kind: "create_map_location_pin", mapId: state.activeMapId, layerId: locationLayerId, title: activeLocationNode.title, x, y, linkedNodeId: activeLocationNode.id, color: String(activeLocationNode.props?.color ?? "#22c55e") }]);
      }}
    />}
    rightPanel={selectedObject ? <MapLocationInspector object={selectedObject} node={selectedObjectNode} onCommit={actions.commit} /> : <MapInspector activeMap={activeMap} onCommit={actions.commit} />}
    bottomPanel={<>
      <MapLayerPanel layers={visibleLayers} activeLayerId={activeLayerId} onSelect={actions.setActiveMapLayer} />
      <div className="nv-panel"><h4>已放置地点</h4><div className="nv-list">{state.map.objects.filter((o) => o.mapId === state.activeMapId && o.kind === "location_marker").map((o) => <div className="nv-list-row" key={o.id} onClick={() => actions.select({ kind: "map_object", mapObjectId: o.id })}><span>📍 {o.title}</span><small>{o.linkedNodeId}</small></div>)}</div></div>
      <div className="nv-panel nv-rpgmaker-cheatsheet"><h4>当前版本</h4><p>默认图块换成 MageCity；palette 按 32×32 切片；事件系统移除；故事图地点节点可作为地图标记放置、拖动和保存。</p></div>
    </>}
  />;
}

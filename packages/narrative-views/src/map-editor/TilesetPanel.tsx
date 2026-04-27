"use client";
import { type CSSProperties, useMemo, useState } from "react";
import type { MapBrush, RpgMakerEngine, RpgMakerSheetKind, Tileset, TilesetTile } from "../core/types";

const SHEET_ORDER: Record<RpgMakerEngine, Array<RpgMakerSheetKind | "region">> = {
  xp: ["xp_tileset", "region"],
  vx: ["vx_a1", "vx_a2", "vx_a3", "vx_a4", "vx_a5", "vx_b", "vx_c", "vx_d", "vx_e", "region"],
  vxa: ["vx_a1", "vx_a2", "vx_a3", "vx_a4", "vx_a5", "vx_b", "vx_c", "vx_d", "vx_e", "region"],
  mv: ["mv_a1", "mv_a2", "mv_a3", "mv_a4", "mv_a5", "mv_b", "mv_c", "mv_d", "mv_e", "region"],
  mz: ["mv_a1", "mv_a2", "mv_a3", "mv_a4", "mv_a5", "mv_b", "mv_c", "mv_d", "mv_e", "region"]
};

type TileEntry = { tile: TilesetTile; index: number; columns: number; tileSize: number; tilesetTitle: string };

type DragState = { sheet: string; startId: string; endId: string } | null;

export function TilesetPanel({
  tilesets,
  activeTile,
  activeBrush,
  activeEngine,
  onSelect,
  onSelectBrush
}: {
  tilesets: Tileset[];
  activeTile: string;
  activeBrush: MapBrush;
  activeEngine: RpgMakerEngine | string;
  onSelect: (tile: string) => void;
  onSelectBrush: (brush: MapBrush) => void;
}) {
  const engine = (activeEngine in SHEET_ORDER ? activeEngine : "mz") as RpgMakerEngine;
  const sheetOrder = SHEET_ORDER[engine];
  const firstSheetWithTiles = sheetOrder.find((sheet) => sheet === "region" || collectSheetTiles(tilesets, sheet).length > 0) ?? sheetOrder[0];
  const [activeSheet, setActiveSheet] = useState<string>(String(firstSheetWithTiles));
  const [drag, setDrag] = useState<DragState>(null);

  const actualSheet = sheetOrder.includes(activeSheet as RpgMakerSheetKind | "region") ? activeSheet : String(firstSheetWithTiles);
  const entries = useMemo(() => collectSheetTiles(tilesets, actualSheet), [tilesets, actualSheet]);
  const regionEntries = useMemo(() => makeRegionEntries(), []);
  const displayEntries = actualSheet === "region" ? regionEntries : entries;
  const columns = actualSheet === "region" ? 8 : (displayEntries[0]?.columns ?? 8);
  const selectionBrush = drag && drag.sheet === actualSheet ? buildBrushFromRange(displayEntries, drag.startId, drag.endId, columns) : activeBrush;
  const selectedIds = new Set(selectionBrush.cells.map((c) => c.tile));

  const commitSingle = (entry: TileEntry) => {
    const brush = { id: `brush:${entry.tile.id}`, label: entry.tile.label, width: 1, height: 1, cells: [{ dx: 0, dy: 0, tile: entry.tile.id }] };
    onSelect(entry.tile.id);
    onSelectBrush(brush);
  };

  const commitRange = (nextDrag: NonNullable<DragState>) => {
    if (nextDrag.sheet !== actualSheet) return;
    const brush = buildBrushFromRange(displayEntries, nextDrag.startId, nextDrag.endId, columns);
    const firstTile = brush.cells[0]?.tile;
    if (!firstTile) return;
    onSelect(firstTile);
    onSelectBrush(brush);
  };

  return <div className="nv-section nv-tileset-panel">
    <div className="nv-section-title"><span>Tile Palette</span><button className="nv-button">上传</button></div>
    <div className="nv-rpg-maker-strip"><span className="nv-pill">兼容 {engine.toUpperCase()}</span><span className="nv-help-inline">A1~A5 / B~E / R；按住拖拽可框选多格 Brush</span></div>
    <div className="nv-tileset-tabs">
      {sheetOrder.map((sheet) => <button key={sheet} className={`nv-tileset-tab ${actualSheet === sheet ? "active" : ""}`} onClick={() => setActiveSheet(String(sheet))}>{shortSheetLabel(String(sheet))}</button>)}
    </div>
    <div className="nv-brush-summary">
      <span className="nv-pill">Brush {activeBrush.width}×{activeBrush.height}</span>
      <span className="nv-help-inline">当前：{activeBrush.label}</span>
    </div>
    {actualSheet !== "region" ? <div className="nv-tile-sheet-title"><span>{sheetLabel(actualSheet)}</span><small>{displayEntries.length} tiles</small></div> : <div className="nv-tile-sheet-title"><span>Region ID</span><small>1-32</small></div>}
    <div
      className="nv-rpg-tile-grid"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      onMouseLeave={() => { if (drag) commitRange(drag); setDrag(null); }}
      onMouseUp={() => { if (drag) commitRange(drag); setDrag(null); }}
    >
      {displayEntries.map((entry) => {
        const t = entry.tile;
        const active = activeTile === t.id || selectedIds.has(t.id);
        return <button
          key={t.id}
          className={`nv-tile-button ${active ? "active" : ""} ${drag?.endId === t.id ? "hover" : ""}`}
          onMouseDown={(ev: any) => { ev.preventDefault(); const next = { sheet: actualSheet, startId: t.id, endId: t.id }; setDrag(next); commitSingle(entry); }}
          onMouseEnter={() => drag?.sheet === actualSheet && setDrag({ ...drag, endId: t.id })}
          title={`${t.label}${t.autotile ? " · autotile" : ""}`}
        >
          <span className="nv-color-swatch" style={tilePreviewStyle(t)} />
          {t.autotile ? <i>A</i> : null}
          {actualSheet === "region" ? <b>{t.id.replace("region:", "")}</b> : null}
        </button>;
      })}
    </div>
    <div className="nv-help">左键单击选择 1×1；按住左键在 palette 上拖出矩形可获得多格 brush；右键地图吸管可直接从地图取 tile。R 页会写入 region:* 图块，建议配合“通行/碰撞”图层。</div>
  </div>;
}

function collectSheetTiles(tilesets: Tileset[], sheet: string): TileEntry[] {
  const out: TileEntry[] = [];
  for (const ts of tilesets) {
    for (const tile of ts.tiles) {
      const tileSheet = tile.sheet ?? ts.rpgMaker?.sheetKind ?? "custom";
      if (tileSheet !== sheet) continue;
      out.push({ tile, index: tile.index ?? out.length, columns: ts.rpgMaker?.columns ?? 8, tileSize: ts.tileSize, tilesetTitle: ts.title });
    }
  }
  return out.sort((a, b) => a.index - b.index || a.tile.id.localeCompare(b.tile.id));
}

function makeRegionEntries(): TileEntry[] {
  const colors = ["#ef4444", "#f97316", "#f59e0b", "#eab308", "#84cc16", "#22c55e", "#14b8a6", "#06b6d4", "#0ea5e9", "#3b82f6", "#6366f1", "#8b5cf6", "#a855f7", "#d946ef", "#ec4899", "#f43f5e"];
  const entries: TileEntry[] = [];
  for (let i = 1; i <= 32; i++) {
    entries.push({
      tile: { id: `region:${i}`, label: `Region ${i}`, color: colors[(i - 1) % colors.length] },
      index: i - 1,
      columns: 8,
      tileSize: 48,
      tilesetTitle: "Region"
    });
  }
  return entries;
}

function buildBrushFromRange(entries: TileEntry[], startId: string, endId: string, columns: number): MapBrush {
  const byId = new Map(entries.map((e) => [e.tile.id, e]));
  const a = byId.get(startId);
  const b = byId.get(endId);
  if (!a || !b) return { id: `brush:${startId}`, label: startId, width: 1, height: 1, cells: [{ dx: 0, dy: 0, tile: startId }] };
  const ax = a.index % columns, ay = Math.floor(a.index / columns);
  const bx = b.index % columns, by = Math.floor(b.index / columns);
  const minX = Math.min(ax, bx), maxX = Math.max(ax, bx);
  const minY = Math.min(ay, by), maxY = Math.max(ay, by);
  const byIndex = new Map(entries.map((e) => [e.index, e]));
  const cells: MapBrush["cells"] = [];
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const entry = byIndex.get(y * columns + x);
      if (entry) cells.push({ dx: x - minX, dy: y - minY, tile: entry.tile.id });
    }
  }
  return { id: `brush:${startId}:${endId}`, label: `${a.tile.label} → ${b.tile.label}`, width: maxX - minX + 1, height: maxY - minY + 1, cells };
}

function tilePreviewStyle(t: TilesetTile): CSSProperties {
  if (!t.imageSrc) return { background: t.color };
  return {
    backgroundImage: `url(${t.imageSrc})`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: `-${t.sourceX ?? 0}px -${t.sourceY ?? 0}px`,
    width: `${t.sourceWidth ?? 32}px`,
    height: `${t.sourceHeight ?? 32}px`,
    imageRendering: "pixelated" as any
  };
}

function shortSheetLabel(sheet: string) {
  if (sheet === "region") return "R";
  if (sheet === "xp_tileset") return "XP";
  return sheet.replace("mv_", "").replace("vx_", "").toUpperCase();
}
function sheetLabel(sheet: string) {
  return sheet.replace("mv_", "MZ/MV ").replace("vx_", "VX/VXA ").replace("xp_tileset", "XP Tileset").toUpperCase();
}

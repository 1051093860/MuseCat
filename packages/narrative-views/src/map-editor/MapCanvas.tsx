"use client";

import { useCallback, useRef } from "react";
import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from "pixi.js";
import type { MapBrush, MapObject, MapSnapshot, MapTileErase, MapTileWrite, MapTool, NarrativeSelection, TileCell } from "../core/types";
import { PixiCanvasHost } from "../pixi/PixiCanvasHost";
import { clearStage, color, makeText, roundedPanel } from "../pixi/pixiHelpers";

type Camera = { x: number; y: number; zoom: number };
type Cell = { x: number; y: number };
type StrokeMode = "paint" | "erase" | "rectangle";
type PendingPaintCell = MapTileWrite;

type PropsRef = {
  snapshot: MapSnapshot;
  activeMapId: string;
  selected: NarrativeSelection;
  activeTile: string;
  activeBrush: MapBrush;
  activeLayerId: string;
  tool: MapTool;
  onSelectObject: (id: string) => void;
  onSelectMap: (id: string) => void;
  onPaintTiles: (cells: MapTileWrite[]) => void;
  onEraseTiles: (cells: MapTileErase[]) => void;
  onPickTile: (tile: string) => void;
  onMoveObject: (id: string, x: number, y: number) => void;
  onCreateLocation: (x: number, y: number) => void;
};

type LocalState = {
  hoverCell: Cell | null;
  isPanning: boolean;
  lastPointer: Cell;
  dragObjectId: string;
  dragOffset: Cell;
  lastAnchor: Cell | null;
  strokeMode: StrokeMode | null;
  strokeCells: Map<string, PendingPaintCell>;
  eraseCells: Map<string, MapTileErase>;
  rectStart: Cell | null;
  rectEnd: Cell | null;
  previewObject: MapObject | null;
  textureCache: Map<string, Texture | null>;
  frameTextureCache: Map<string, Texture>;
};

export function MapCanvas(props: {
  snapshot: MapSnapshot;
  activeMapId: string;
  selected: NarrativeSelection;
  activeTile: string;
  activeBrush: MapBrush;
  activeLayerId: string;
  tool: MapTool;
  onSelectObject: (id: string) => void;
  onSelectMap: (id: string) => void;
  onPaintTiles: (cells: MapTileWrite[]) => void;
  onEraseTiles: (cells: MapTileErase[]) => void;
  onPickTile: (tile: string) => void;
  onMoveObject: (id: string, x: number, y: number) => void;
  onCreateLocation: (x: number, y: number) => void;
}) {
  const propsRef = useRef<PropsRef>(props);
  propsRef.current = props;

  const onReady = useCallback((app: import("pixi.js").Application) => {
    const root = new Container();
    app.stage.addChild(root);
    app.stage.eventMode = "static";

    const camera: Camera = { x: 32, y: 32, zoom: 1 };
    const local: LocalState = {
      hoverCell: null,
      isPanning: false,
      lastPointer: { x: 0, y: 0 },
      dragObjectId: "",
      dragOffset: { x: 0, y: 0 },
      lastAnchor: null,
      strokeMode: null,
      strokeCells: new Map(),
      eraseCells: new Map(),
      rectStart: null,
      rectEnd: null,
      previewObject: null,
      textureCache: new Map<string, Texture | null>(),
      frameTextureCache: new Map<string, Texture>()
    };

    const requestDraw = () => {
      app.stage.hitArea = app.screen;
      preloadTileTextures(propsRef.current.snapshot, local.textureCache, requestDraw);
      drawMap(root, app.renderer.width, app.renderer.height, camera, local, propsRef.current);
    };

    const toWorld = (global: Cell) => ({ x: (global.x - camera.x) / camera.zoom, y: (global.y - camera.y) / camera.zoom });
    const currentMap = () => propsRef.current.snapshot.maps.find((m) => m.id === propsRef.current.activeMapId) ?? propsRef.current.snapshot.maps[0];
    const worldToCell = (global: Cell) => {
      const map = currentMap();
      const p = toWorld(global);
      return { x: Math.floor(p.x / map.gridSize), y: Math.floor(p.y / map.gridSize) };
    };
    const cellInBounds = (x: number, y: number) => {
      const map = currentMap();
      return x >= 0 && y >= 0 && x < map.width && y < map.height;
    };
    const objectAt = (global: Cell) => {
      const map = currentMap();
      const p = toWorld(global);
      const objects = propsRef.current.snapshot.objects.filter((o) => o.mapId === map.id);
      for (let i = objects.length - 1; i >= 0; i--) {
        const o = objects[i];
        const x = o.x * map.gridSize;
        const y = o.y * map.gridSize;
        const w = o.width * map.gridSize;
        const h = o.height * map.gridSize;
        if (p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h) return o;
      }
      return null;
    };

    const getTopTileAt = (x: number, y: number) => {
      const props = propsRef.current;
      const map = currentMap();
      const visibleLayers = props.snapshot.layers.filter((l) => l.mapId === map.id && l.visible && (l.kind === "tile" || l.kind === "region")).sort((a, b) => (b.order ?? 0) - (a.order ?? 0));
      const tiles = props.snapshot.tiles[map.id] ?? [];
      for (const layer of visibleLayers) {
        const hit = tiles.find((t) => t.layerId === layer.id && t.x === x && t.y === y);
        if (hit) return hit.tile;
      }
      return "";
    };

    const addBrushAt = (x: number, y: number, mode: StrokeMode) => {
      const brush = propsRef.current.activeBrush;
      for (const c of brush.cells) {
        const tx = x + c.dx;
        const ty = y + c.dy;
        if (!cellInBounds(tx, ty)) continue;
        const key = `${tx}:${ty}`;
        if (mode === "erase") local.eraseCells.set(key, { x: tx, y: ty });
        else local.strokeCells.set(key, { x: tx, y: ty, tile: c.tile });
      }
    };

    const addLineBrush = (from: Cell | null, to: Cell, mode: StrokeMode) => {
      if (!from) {
        addBrushAt(to.x, to.y, mode);
        return;
      }
      for (const p of rasterLine(from.x, from.y, to.x, to.y)) addBrushAt(p.x, p.y, mode);
    };

    const beginStroke = (cell: Cell, mode: StrokeMode) => {
      local.strokeMode = mode;
      local.strokeCells.clear();
      local.eraseCells.clear();
      local.lastAnchor = cell;
      if (mode === "rectangle") {
        local.rectStart = cell;
        local.rectEnd = cell;
      } else {
        addBrushAt(cell.x, cell.y, mode);
      }
    };

    const commitStroke = () => {
      if (local.strokeMode === "rectangle" && local.rectStart && local.rectEnd) {
        local.strokeCells.clear();
        for (const c of rectangleCells(local.rectStart, local.rectEnd)) addBrushAt(c.x, c.y, "paint");
      }
      const paintCells = Array.from(local.strokeCells.values());
      const eraseCells = Array.from(local.eraseCells.values());
      if (paintCells.length) propsRef.current.onPaintTiles(paintCells);
      if (eraseCells.length) propsRef.current.onEraseTiles(eraseCells);
      local.strokeMode = null;
      local.strokeCells.clear();
      local.eraseCells.clear();
      local.rectStart = null;
      local.rectEnd = null;
      local.lastAnchor = null;
    };

    const floodFill = (cell: Cell) => {
      if (!cellInBounds(cell.x, cell.y)) return;
      const props = propsRef.current;
      const map = currentMap();
      const layerMap = buildLayerMap(props.snapshot.tiles[map.id] ?? [], props.activeLayerId);
      const target = layerMap.get(`${cell.x}:${cell.y}`) ?? "";
      const replacement = propsRef.current.activeBrush.cells[0]?.tile ?? propsRef.current.activeTile;
      if (target === replacement) return;
      const out: MapTileWrite[] = [];
      const q: Cell[] = [cell];
      const seen = new Set<string>();
      while (q.length) {
        const c = q.shift()!;
        const key = `${c.x}:${c.y}`;
        if (seen.has(key) || !cellInBounds(c.x, c.y)) continue;
        seen.add(key);
        if ((layerMap.get(key) ?? "") !== target) continue;
        out.push({ x: c.x, y: c.y, tile: replacement });
        q.push({ x: c.x + 1, y: c.y }, { x: c.x - 1, y: c.y }, { x: c.x, y: c.y + 1 }, { x: c.x, y: c.y - 1 });
        if (out.length > map.width * map.height) break;
      }
      if (out.length) propsRef.current.onPaintTiles(out);
    };

    app.stage.on("pointerdown", (ev: any) => {
      const p = ev.global as Cell;
      local.lastPointer = { x: p.x, y: p.y };
      const tool = propsRef.current.tool;
      const cell = worldToCell(p);
      local.hoverCell = cellInBounds(cell.x, cell.y) ? cell : null;

      if (ev.button === 2 && tool !== "pan") {
        const picked = cellInBounds(cell.x, cell.y) ? getTopTileAt(cell.x, cell.y) : "";
        if (picked) propsRef.current.onPickTile(picked);
        requestDraw();
        return;
      }

      if (ev.button === 1 || tool === "pan") {
        local.isPanning = true;
        return;
      }

      const hit = objectAt(p);
      if (hit && (tool === "select" || tool === "location")) {
        propsRef.current.onSelectObject(hit.id);
        if (tool === "select") {
          local.dragObjectId = hit.id;
          const map = currentMap();
          const wp = toWorld(p);
          local.dragOffset = { x: wp.x / map.gridSize - hit.x, y: wp.y / map.gridSize - hit.y };
        }
        requestDraw();
        return;
      }

      if (!cellInBounds(cell.x, cell.y)) {
        propsRef.current.onSelectMap(currentMap().id);
        requestDraw();
        return;
      }

      if (tool === "location") {
        propsRef.current.onCreateLocation(cell.x, cell.y);
        requestDraw();
        return;
      }
      if (tool === "eyedropper") {
        const picked = getTopTileAt(cell.x, cell.y);
        if (picked) propsRef.current.onPickTile(picked);
        requestDraw();
        return;
      }
      if (tool === "fill") {
        floodFill(cell);
        requestDraw();
        return;
      }
      if (tool === "paint" || tool === "region") {
        beginStroke(cell, "paint");
        requestDraw();
        return;
      }
      if (tool === "erase") {
        beginStroke(cell, "erase");
        requestDraw();
        return;
      }
      if (tool === "rectangle") {
        beginStroke(cell, "rectangle");
        requestDraw();
      }
    });

    app.stage.on("pointermove", (ev: any) => {
      const p = ev.global as Cell;
      const cell = worldToCell(p);
      local.hoverCell = cellInBounds(cell.x, cell.y) ? cell : null;

      if (local.isPanning) {
        camera.x += p.x - local.lastPointer.x;
        camera.y += p.y - local.lastPointer.y;
        local.lastPointer = { x: p.x, y: p.y };
        requestDraw();
        return;
      }

      if (local.dragObjectId) {
        const map = currentMap();
        const wp = toWorld(p);
        const nx = clamp(Math.round(wp.x / map.gridSize - local.dragOffset.x), 0, map.width - 1);
        const ny = clamp(Math.round(wp.y / map.gridSize - local.dragOffset.y), 0, map.height - 1);
        const obj = propsRef.current.snapshot.objects.find((o) => o.id === local.dragObjectId);
        if (obj) local.previewObject = { ...obj, x: nx, y: ny };
        requestDraw();
        return;
      }

      if (local.strokeMode && local.hoverCell) {
        if (local.strokeMode === "rectangle") {
          local.rectEnd = local.hoverCell;
        } else {
          addLineBrush(local.lastAnchor, local.hoverCell, local.strokeMode);
          local.lastAnchor = local.hoverCell;
        }
      }
      requestDraw();
    });

    const endPointer = () => {
      if (local.dragObjectId && local.previewObject) propsRef.current.onMoveObject(local.dragObjectId, local.previewObject.x, local.previewObject.y);
      if (local.strokeMode) commitStroke();
      local.isPanning = false;
      local.dragObjectId = "";
      local.previewObject = null;
      requestDraw();
    };
    app.stage.on("pointerup", endPointer);
    app.stage.on("pointerupoutside", endPointer);

    const wheel = (ev: WheelEvent) => {
      ev.preventDefault();
      const rect = app.canvas.getBoundingClientRect();
      const mx = ev.clientX - rect.left;
      const my = ev.clientY - rect.top;
      const before = toWorld({ x: mx, y: my });
      const factor = ev.deltaY > 0 ? 0.9 : 1.1;
      camera.zoom = clamp(camera.zoom * factor, 0.25, 3.2);
      camera.x = mx - before.x * camera.zoom;
      camera.y = my - before.y * camera.zoom;
      requestDraw();
    };
    const contextMenu = (ev: MouseEvent) => ev.preventDefault();
    app.canvas.addEventListener("wheel", wheel, { passive: false });
    app.canvas.addEventListener("contextmenu", contextMenu);

    app.stage.on("nv:resize", requestDraw);
    requestDraw();

    return () => {
      app.canvas.removeEventListener("wheel", wheel);
      app.canvas.removeEventListener("contextmenu", contextMenu);
      app.stage.off("nv:resize", requestDraw);
      app.stage.off("pointerup", endPointer);
      app.stage.off("pointerupoutside", endPointer);
      root.destroy({ children: true });
    };
  }, []);

  const onUpdate = useCallback((app: import("pixi.js").Application) => {
    app.stage.emit("nv:resize");
  }, [props.snapshot, props.activeMapId, props.selected, props.activeTile, props.activeBrush, props.activeLayerId, props.tool]);

  return <PixiCanvasHost className="nv-pixi-host" onReady={onReady} onUpdate={onUpdate} />;
}

function drawMap(root: Container, width: number, height: number, camera: Camera, local: LocalState, props: PropsRef) {
  clearStage(root);
  const world = new Container();
  root.addChild(world);
  updateWorldTransform(world, camera);

  const snapshot = props.snapshot;
  const map = snapshot.maps.find((m) => m.id === props.activeMapId) ?? snapshot.maps[0];
  const boardW = map.width * map.gridSize;
  const boardH = map.height * map.gridSize;

  const bg = new Graphics();
  bg.rect(0, 0, width, height).fill({ color: 0x070b12 });
  root.addChildAt(bg, 0);

  const tileDefs = Object.fromEntries(snapshot.tilesets.flatMap((ts) => ts.tiles.map((t) => [t.id, t])));
  const tileColor = Object.fromEntries(snapshot.tilesets.flatMap((ts) => ts.tiles.map((t) => [t.id, t.color])));
  const layers = snapshot.layers.filter((l) => l.mapId === map.id && l.visible).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const tiles = snapshot.tiles[map.id] ?? [];
  const view = visibleTileBounds(camera, width, height, map.gridSize, map.width, map.height);

  const board = new Graphics();
  board.roundRect(-8, -8, boardW + 16, boardH + 16, 10).fill({ color: 0x08111c }).stroke({ color: 0x334155, width: 1, alpha: 0.85 });
  world.addChild(board);

  for (const layer of layers.filter((l) => l.kind === "tile" || l.kind === "region")) {
    const layerContainer = new Container();
    const g = new Graphics();
    layerContainer.addChild(g);
    const layerTiles = tiles.filter((t) => t.layerId === layer.id && t.x >= view.minX && t.x <= view.maxX && t.y >= view.minY && t.y <= view.maxY);
    if (layerTiles.length === 0 && layer.id === props.activeLayerId) g.rect(0, 0, boardW, boardH).fill({ color: 0x0f172a, alpha: 0.18 });
    const layerMap = buildLayerMap(tiles, layer.id);
    for (const t of layerTiles) drawTile(layerContainer, g, t, map.gridSize, layer.opacity, tileDefs, tileColor, local.textureCache, local.frameTextureCache, layerMap);
    world.addChild(layerContainer);
  }

  if (local.strokeCells.size) {
    const preview = new Graphics();
    for (const c of local.strokeCells.values()) drawGhostCell(preview, c.x, c.y, map.gridSize, ghostColor(c.tile, tileColor), 0.62);
    world.addChild(preview);
  }
  if (local.eraseCells.size) {
    const preview = new Graphics();
    for (const c of local.eraseCells.values()) drawGhostCell(preview, c.x, c.y, map.gridSize, 0xef4444, 0.42);
    world.addChild(preview);
  }

  if (camera.zoom > 0.38) {
    const grid = new Graphics();
    for (let x = view.minX; x <= view.maxX + 1; x++) grid.moveTo(x * map.gridSize, view.minY * map.gridSize).lineTo(x * map.gridSize, (view.maxY + 1) * map.gridSize);
    for (let y = view.minY; y <= view.maxY + 1; y++) grid.moveTo(view.minX * map.gridSize, y * map.gridSize).lineTo((view.maxX + 1) * map.gridSize, y * map.gridSize);
    grid.stroke({ color: 0x1e293b, width: 1 / camera.zoom, alpha: camera.zoom > 0.75 ? 0.55 : 0.25 });
    world.addChild(grid);
  }

  const activeLayer = snapshot.layers.find((l) => l.id === props.activeLayerId);
  drawHoverAndBrush(world, local, props, map.gridSize, tileColor, camera.zoom);

  const objects = snapshot.objects.filter((o) => o.mapId === map.id).map((o) => local.previewObject?.id === o.id ? local.previewObject : o);
  for (const obj of objects) {
    const layer = snapshot.layers.find((l) => l.id === obj.layerId);
    if (layer && !layer.visible) continue;
    const active = props.selected.kind === "map_object" && props.selected.mapObjectId === obj.id;
    const x = obj.x * map.gridSize;
    const y = obj.y * map.gridSize;
    const w = obj.width * map.gridSize;
    const h = obj.height * map.gridSize;
    const fill = color(obj.color, 0x22c55e);
    const shape = roundedPanel(x, y, w, h, 8, fill, active ? 0x60a5fa : 0xffffff, active ? 3 / camera.zoom : 1 / camera.zoom, 0.9);
    world.addChild(shape);
    if (camera.zoom > 0.48) world.addChild(makeText(objectIcon(obj.kind), x + 8, y + 6, { size: 13, color: 0xffffff, weight: "700" }));
    if (camera.zoom > 0.62) world.addChild(makeText(obj.title, x + 10, y + Math.max(22, h / 2 - 5), { size: 12, color: 0xffffff, weight: "700" }));
  }

  const frame = new Graphics();
  frame.rect(0, 0, boardW, boardH).stroke({ color: 0x64748b, width: 2 / camera.zoom, alpha: 0.9 });
  world.addChild(frame);

  const label = roundedPanel(16, 16, 560, 56, 8, 0x0f172a, 0x334155, 1, 0.9);
  root.addChild(label);
  root.addChild(makeText(`${map.title} · ${map.width}×${map.height} · ${map.gridSize}px · ${map.rpgMakerEngine?.toUpperCase() ?? "通用"}`, 30, 24, { size: 13, color: 0xdbeafe, weight: "700" }));
  root.addChild(makeText(`工具 ${toolLabel(props.tool)} · 图层 ${activeLayer?.title ?? props.activeLayerId} · Brush ${props.activeBrush.width}×${props.activeBrush.height} · ${props.activeTile}`, 30, 42, { size: 11, color: 0x93c5fd }));
  root.addChild(makeText(`左键绘制/框选 · 地点工具放置故事图地点节点 · 右键吸管 · 中键/平移工具移动视图`, 30, 58, { size: 10, color: 0x64748b }));
}

function drawTile(layerContainer: Container, g: Graphics, t: TileCell, gridSize: number, opacity: number, tileDefs: Record<string, any>, tileColor: Record<string, string>, cache: Map<string, Texture | null>, frameCache: Map<string, Texture>, layerMap: Map<string, string>) {
  const def = tileDefs[t.tile];
  const src = def?.imageSrc;
  const baseTex = src ? cache.get(src) : null;
  const tex = baseTex ? getTileTexture(t.tile, def, baseTex, frameCache) : null;
  if (src && tex) {
    const sprite = new Sprite(tex);
    sprite.x = t.x * gridSize;
    sprite.y = t.y * gridSize;
    sprite.width = gridSize;
    sprite.height = gridSize;
    sprite.alpha = opacity;
    layerContainer.addChild(sprite);
    return;
  }
  const fill = ghostColor(t.tile, tileColor);
  const alpha = t.tile.startsWith("region:") ? Math.min(0.72, opacity) : opacity;
  g.rect(t.x * gridSize, t.y * gridSize, gridSize, gridSize).fill({ color: fill, alpha });
  if (def?.autotile) drawAutotileEdges(g, t, gridSize, fill, layerMap);
  if (t.tile.startsWith("region:")) {
    g.rect(t.x * gridSize + 4, t.y * gridSize + 4, gridSize - 8, gridSize - 8).stroke({ color: 0xffffff, width: 1, alpha: 0.35 });
  }
}

function drawHoverAndBrush(world: Container, local: LocalState, props: PropsRef, gridSize: number, tileColor: Record<string, string>, zoom: number) {
  if (!local.hoverCell) return;
  const h = new Graphics();
  const c = local.hoverCell;
  if (props.tool === "rectangle" && local.rectStart && local.rectEnd) {
    for (const rc of rectangleCells(local.rectStart, local.rectEnd)) drawGhostCell(h, rc.x, rc.y, gridSize, ghostColor(props.activeTile, tileColor), 0.18);
    h.rect(Math.min(local.rectStart.x, local.rectEnd.x) * gridSize, Math.min(local.rectStart.y, local.rectEnd.y) * gridSize, (Math.abs(local.rectStart.x - local.rectEnd.x) + 1) * gridSize, (Math.abs(local.rectStart.y - local.rectEnd.y) + 1) * gridSize).stroke({ color: 0x60a5fa, width: 2 / zoom, alpha: 0.9 });
  } else if (["paint", "region", "erase"].includes(props.tool)) {
    for (const bc of props.activeBrush.cells) {
      const x = c.x + bc.dx;
      const y = c.y + bc.dy;
      drawGhostCell(h, x, y, gridSize, props.tool === "erase" ? 0xef4444 : ghostColor(bc.tile, tileColor), props.tool === "erase" ? 0.25 : 0.22);
    }
  }
  if (props.tool === "location") {
    h.roundRect(c.x * gridSize + 4, c.y * gridSize + 4, gridSize * 2 - 8, gridSize - 8, 7).fill({ color: 0x22c55e, alpha: 0.28 }).stroke({ color: 0xbbf7d0, width: 2 / zoom, alpha: 0.9 });
  }
  h.rect(c.x * gridSize, c.y * gridSize, gridSize, gridSize)
    .stroke({ color: props.tool === "erase" ? 0xef4444 : props.tool === "location" ? 0x22c55e : 0x60a5fa, width: 2 / zoom, alpha: 0.9 });
  world.addChild(h);
}

function drawGhostCell(g: Graphics, x: number, y: number, gridSize: number, fill: number, alpha: number) {
  g.rect(x * gridSize, y * gridSize, gridSize, gridSize).fill({ color: fill, alpha }).stroke({ color: 0xffffff, width: 1, alpha: 0.2 });
}

function drawAutotileEdges(g: Graphics, t: TileCell, gridSize: number, fill: number, layerMap: Map<string, string>) {
  const same = (x: number, y: number) => layerMap.get(`${x}:${y}`) === t.tile;
  const x = t.x * gridSize;
  const y = t.y * gridSize;
  const edgeColor = shade(fill, -38);
  if (!same(t.x, t.y - 1)) g.rect(x, y, gridSize, 4).fill({ color: edgeColor, alpha: 0.36 });
  if (!same(t.x, t.y + 1)) g.rect(x, y + gridSize - 4, gridSize, 4).fill({ color: edgeColor, alpha: 0.36 });
  if (!same(t.x - 1, t.y)) g.rect(x, y, 4, gridSize).fill({ color: edgeColor, alpha: 0.36 });
  if (!same(t.x + 1, t.y)) g.rect(x + gridSize - 4, y, 4, gridSize).fill({ color: edgeColor, alpha: 0.36 });
}

function getTileTexture(tileId: string, def: any, base: Texture, frameCache: Map<string, Texture>) {
  const sx = Number(def?.sourceX ?? 0);
  const sy = Number(def?.sourceY ?? 0);
  const sw = Number(def?.sourceWidth ?? 0);
  const sh = Number(def?.sourceHeight ?? 0);
  if (!sw || !sh) return base;
  const key = `${tileId}:${sx}:${sy}:${sw}:${sh}`;
  const cached = frameCache.get(key);
  if (cached) return cached;
  const framed = new Texture({ source: (base as any).source, frame: new Rectangle(sx, sy, sw, sh) } as any);
  frameCache.set(key, framed);
  return framed;
}

function preloadTileTextures(snapshot: MapSnapshot, cache: Map<string, Texture | null>, requestDraw: () => void) {
  for (const tile of snapshot.tilesets.flatMap((ts) => ts.tiles)) {
    if (!tile.imageSrc || cache.has(tile.imageSrc)) continue;
    cache.set(tile.imageSrc, null);
    Assets.load(tile.imageSrc)
      .then((texture) => {
        cache.set(tile.imageSrc!, texture as Texture);
        requestDraw();
      })
      .catch(() => {
        cache.delete(tile.imageSrc!);
      });
  }
}

function updateWorldTransform(world: Container, camera: Camera) {
  world.position.set(camera.x, camera.y);
  world.scale.set(camera.zoom);
}
function buildLayerMap(tiles: TileCell[], layerId: string) {
  const out = new Map<string, string>();
  for (const t of tiles) if (t.layerId === layerId) out.set(`${t.x}:${t.y}`, t.tile);
  return out;
}
function visibleTileBounds(camera: Camera, width: number, height: number, gridSize: number, mapW: number, mapH: number) {
  const minX = clamp(Math.floor((-camera.x) / camera.zoom / gridSize) - 2, 0, mapW - 1);
  const minY = clamp(Math.floor((-camera.y) / camera.zoom / gridSize) - 2, 0, mapH - 1);
  const maxX = clamp(Math.ceil((width - camera.x) / camera.zoom / gridSize) + 2, 0, mapW - 1);
  const maxY = clamp(Math.ceil((height - camera.y) / camera.zoom / gridSize) + 2, 0, mapH - 1);
  return { minX, minY, maxX, maxY };
}
function rectangleCells(a: Cell, b: Cell) {
  const cells: Cell[] = [];
  for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) cells.push({ x, y });
  return cells;
}
function rasterLine(x0: number, y0: number, x1: number, y1: number) {
  const out: Cell[] = [];
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0, y = y0;
  while (true) {
    out.push({ x, y });
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return out;
}
function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)); }
function ghostColor(tile: string, tileColor: Record<string, string>) {
  if (tile.startsWith("region:")) return regionColor(Number(tile.split(":")[1]));
  return color(tileColor[tile], 0x334155);
}
function regionColor(n: number) {
  const palette = [0xef4444, 0xf97316, 0xf59e0b, 0xeab308, 0x84cc16, 0x22c55e, 0x14b8a6, 0x06b6d4, 0x0ea5e9, 0x3b82f6, 0x6366f1, 0x8b5cf6, 0xa855f7, 0xd946ef, 0xec4899, 0xf43f5e];
  return palette[(Math.max(1, n) - 1) % palette.length];
}
function shade(hex: number, amount: number) {
  const r = clamp(((hex >> 16) & 255) + amount, 0, 255);
  const g = clamp(((hex >> 8) & 255) + amount, 0, 255);
  const b = clamp((hex & 255) + amount, 0, 255);
  return (r << 16) + (g << 8) + b;
}
function objectIcon(kind: MapObject["kind"]) {
  if (kind === "location_marker") return "⌂";
  if (kind === "route_path") return "⌁";
  if (kind === "region_boundary") return "▣";
  return "■";
}
function toolLabel(tool: MapTool) {
  return ({ select: "选择/移动", paint: "画笔", rectangle: "矩形", fill: "填充", erase: "橡皮", eyedropper: "吸管", location: "放置地点", region: "区域", pan: "平移" } as Record<MapTool, string>)[tool];
}

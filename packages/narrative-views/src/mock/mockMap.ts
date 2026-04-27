import type { MapDocument, MapLayer, MapObject, MapSnapshot, TileCell, Tileset, TilesetTile } from "../core/types";

const MAGECITY_SRC = "/mock-tilesets/magecity_1.png";
const MAGECITY_TILE_SIZE = 32;
const MAGECITY_COLUMNS = 8;
const MAGECITY_ROWS = 45;

export const mockMaps: MapDocument[] = [
  { id: "map_world", title: "世界地图", kind: "world", width: 48, height: 32, gridSize: 32, rpgMakerEngine: "xp" },
  { id: "map_winterfell", parentId: "map_world", title: "临冬城 · MageCity 默认图块", kind: "city", linkedLocationNodeId: "node_3", width: 48, height: 32, gridSize: 32, rpgMakerEngine: "xp" },
  { id: "map_kings_landing", parentId: "map_world", title: "君临城", kind: "city", linkedLocationNodeId: "node_9", width: 44, height: 30, gridSize: 32, rpgMakerEngine: "xp" },
  { id: "map_river_crossing", parentId: "map_world", title: "灰水河渡口", kind: "region", linkedLocationNodeId: "node_19", width: 40, height: 28, gridSize: 32, rpgMakerEngine: "xp" }
];

function layersFor(mapId: string): MapLayer[] {
  return [
    { id: `${mapId}_terrain`, mapId, title: "地面", kind: "tile", visible: true, locked: false, opacity: 1, order: 0 },
    { id: `${mapId}_upper`, mapId, title: "建筑/装饰", kind: "tile", visible: true, locked: false, opacity: 1, order: 1 },
    { id: `${mapId}_locations`, mapId, title: "故事地点节点", kind: "story", visible: true, locked: false, opacity: 1, order: 2 },
    { id: `${mapId}_collision`, mapId, title: "通行/区域", kind: "region", visible: true, locked: false, opacity: 0.55, order: 3 }
  ];
}
export const mockMapLayers: MapLayer[] = mockMaps.flatMap((m) => layersFor(m.id));

function makeMageCityTiles(): TilesetTile[] {
  const tiles: TilesetTile[] = [];
  for (let i = 0; i < MAGECITY_COLUMNS * MAGECITY_ROWS; i++) {
    const x = (i % MAGECITY_COLUMNS) * MAGECITY_TILE_SIZE;
    const y = Math.floor(i / MAGECITY_COLUMNS) * MAGECITY_TILE_SIZE;
    const transparent = [8, 53, 64, 65, 66, 67, 86, 87, 91, 92, 93, 94, 95, 99, 100, 101, 102, 103, 107, 108, 109, 110, 111, 115, 124, 148, 156, 157, 158, 208, 209, 210, 216, 217, 218, 224, 225, 226, 232, 233, 234, 246, 256, 257, 258, 259, 260, 261, 272, 278, 279, 302, 303, 326, 347, 348, 349, 352, 353, 354, 355, 356, 357, 358, 359].includes(i);
    tiles.push({
      id: `magecity_${i}`,
      label: transparent ? `空白/透明 ${i}` : `MageCity ${i}`,
      color: transparent ? "#020617" : "#475569",
      imageSrc: MAGECITY_SRC,
      sourceX: x,
      sourceY: y,
      sourceWidth: MAGECITY_TILE_SIZE,
      sourceHeight: MAGECITY_TILE_SIZE,
      sheet: "xp_tileset",
      index: i,
      passability: transparent ? "passable" : undefined
    });
  }
  return tiles;
}

export const mockTilesets: Tileset[] = [
  {
    id: "tileset_magecity",
    title: "MageCity 默认图块",
    tileSize: 32,
    sourceKind: "image_asset",
    rpgMaker: { engine: "xp", tileSize: 32, sheetKind: "xp_tileset", columns: MAGECITY_COLUMNS, rows: MAGECITY_ROWS, supportsAutotile: false, note: "用户提供的 256px 宽 RPG Maker XP 风格图块表。" },
    tiles: makeMageCityTiles()
  }
];

function pushRect(tiles: TileCell[], layerId: string, x0: number, y0: number, w: number, h: number, tile: string) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) tiles.push({ x, y, layerId, tile });
}

function generateTiles(map: MapDocument): TileCell[] {
  const terrain = `${map.id}_terrain`;
  const upper = `${map.id}_upper`;
  const tiles: TileCell[] = [];
  const grass = "magecity_0";
  const grass2 = "magecity_211";
  const stone = "magecity_72";
  const stoneAlt = "magecity_80";
  const path = "magecity_264";
  const wall = "magecity_280";
  const wallTop = "magecity_296";
  const brick = "magecity_32";
  const brickDark = "magecity_40";

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const base = (x + y) % 11 === 0 ? grass2 : grass;
      tiles.push({ x, y, layerId: terrain, tile: base });
    }
  }

  if (map.id === "map_winterfell") {
    pushRect(tiles, terrain, 7, 5, 15, 10, stone);
    pushRect(tiles, terrain, 8, 6, 13, 8, stoneAlt);
    pushRect(tiles, terrain, 25, 5, 13, 7, brick);
    pushRect(tiles, terrain, 26, 6, 11, 5, brickDark);
    for (let i = 0; i < 22; i++) tiles.push({ x: 10 + i, y: 20 + Math.round(Math.sin(i / 2) * 2), layerId: terrain, tile: path });
    pushRect(tiles, terrain, 29, 16, 10, 6, wall);
    pushRect(tiles, terrain, 29, 15, 10, 1, wallTop);
    placeDecorations(tiles, upper, [
      [5, 4, 120], [6, 4, 121], [5, 5, 128], [6, 5, 129],
      [28, 3, 96], [29, 3, 97], [30, 3, 98],
      [39, 10, 247], [40, 10, 255],
      [14, 18, 240], [15, 18, 241], [16, 18, 242],
      [37, 23, 335], [41, 24, 350], [42, 24, 351]
    ]);
  } else if (map.id === "map_kings_landing") {
    pushRect(tiles, terrain, 5, 5, 34, 18, brick);
    pushRect(tiles, terrain, 8, 8, 28, 12, stone);
    for (let y = 3; y < 27; y++) tiles.push({ x: 22, y, layerId: terrain, tile: path });
    for (let x = 3; x < 41; x++) tiles.push({ x, y: 15, layerId: terrain, tile: path });
    placeDecorations(tiles, upper, [[7, 4, 24], [31, 4, 25], [12, 7, 60], [13, 7, 61], [14, 7, 62], [15, 7, 63], [27, 7, 171], [28, 7, 179], [29, 7, 180], [31, 17, 152], [32, 17, 153], [34, 17, 154]]);
  } else if (map.id === "map_river_crossing") {
    for (let y = 0; y < map.height; y++) for (let x = 16; x < 22; x++) tiles.push({ x, y, layerId: terrain, tile: "magecity_328" });
    for (let x = 3; x < 35; x++) tiles.push({ x, y: 15 + Math.round(Math.sin(x / 2)), layerId: terrain, tile: path });
    placeDecorations(tiles, upper, [[8, 4, 240], [9, 4, 241], [10, 4, 242], [29, 20, 314], [30, 20, 315], [28, 8, 262], [29, 8, 270]]);
  } else {
    for (let x = 4; x < map.width - 4; x++) tiles.push({ x, y: 16, layerId: terrain, tile: path });
    for (let y = 3; y < map.height - 3; y++) tiles.push({ x: 24, y, layerId: terrain, tile: path });
    placeDecorations(tiles, upper, [[10, 8, 240], [11, 8, 241], [12, 8, 242], [33, 11, 247], [34, 11, 255], [16, 21, 314], [17, 21, 315]]);
  }

  return tiles;
}

function placeDecorations(tiles: TileCell[], layerId: string, entries: Array<[number, number, number]>) {
  for (const [x, y, index] of entries) tiles.push({ x, y, layerId, tile: `magecity_${index}` });
}

export const mockMapObjects: MapObject[] = [
  { id: "loc_winterfell", mapId: "map_winterfell", layerId: "map_winterfell_locations", kind: "location_marker", title: "临冬城", x: 13, y: 9, width: 3, height: 1, color: "#22c55e", linkedNodeId: "node_3", note: "来自故事图的地点节点，可在地图上拖动定位。" },
  { id: "loc_kings_landing", mapId: "map_kings_landing", layerId: "map_kings_landing_locations", kind: "location_marker", title: "君临城", x: 20, y: 14, width: 3, height: 1, color: "#22c55e", linkedNodeId: "node_9" },
  { id: "loc_river", mapId: "map_river_crossing", layerId: "map_river_crossing_locations", kind: "location_marker", title: "灰水河渡口", x: 22, y: 15, width: 4, height: 1, color: "#22c55e", linkedNodeId: "node_19" }
];

export const mockMapSnapshot: MapSnapshot = {
  maps: mockMaps,
  layers: mockMapLayers,
  tilesets: mockTilesets,
  tiles: Object.fromEntries(mockMaps.map((m) => [m.id, generateTiles(m)])),
  objects: mockMapObjects,
  activeMapId: "map_winterfell"
};

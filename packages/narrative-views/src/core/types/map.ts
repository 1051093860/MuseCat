import type { Id, NodeStatus } from "./common";

export type RpgMakerEngine = "xp" | "vx" | "vxa" | "mv" | "mz";

export type MapEditMode = "tile" | "location" | "region";
export type MapTool = "select" | "paint" | "rectangle" | "fill" | "erase" | "eyedropper" | "location" | "region" | "pan";

export type MapBrushCell = { dx: number; dy: number; tile: string };
export type MapBrush = {
  id: string;
  label: string;
  width: number;
  height: number;
  cells: MapBrushCell[];
};

export type MapTileWrite = { x: number; y: number; tile: string };
export type MapTileErase = { x: number; y: number };
export type RpgMakerSheetKind =
  | "xp_tileset"
  | "vx_a1"
  | "vx_a2"
  | "vx_a3"
  | "vx_a4"
  | "vx_a5"
  | "vx_b"
  | "vx_c"
  | "vx_d"
  | "vx_e"
  | "mv_a1"
  | "mv_a2"
  | "mv_a3"
  | "mv_a4"
  | "mv_a5"
  | "mv_b"
  | "mv_c"
  | "mv_d"
  | "mv_e";

export type RpgMakerTilesetProfile = {
  engine: RpgMakerEngine;
  tileSize: 32 | 48;
  sheetKind: RpgMakerSheetKind;
  columns: number;
  rows: number;
  supportsAutotile: boolean;
  note?: string;
};

export type MapDocument = {
  id: Id;
  parentId?: Id;
  title: string;
  kind: "world" | "continent" | "region" | "city" | "district" | "building" | "room" | "custom";
  linkedLocationNodeId?: Id;
  width: number;
  height: number;
  gridSize: number;
  status?: NodeStatus;
  rpgMakerEngine?: RpgMakerEngine;
};

export type MapLayer = {
  id: Id;
  mapId: Id;
  title: string;
  kind: "tile" | "object" | "story" | "region";
  visible: boolean;
  locked: boolean;
  opacity: number;
  order?: number;
};

export type TileCell = { x: number; y: number; tile: string; layerId: Id };

export type TilesetTile = {
  id: string;
  label: string;
  color: string;
  textureHint?: string;
  imageSrc?: string;
  sourceX?: number;
  sourceY?: number;
  sourceWidth?: number;
  sourceHeight?: number;
  sheet?: RpgMakerSheetKind;
  index?: number;
  passability?: "passable" | "blocked" | "counter" | "ladder" | "bush";
  autotile?: boolean;
};

export type Tileset = {
  id: Id;
  title: string;
  tileSize: number;
  sourceKind?: "color_mock" | "rpgmaker" | "image_asset";
  rpgMaker?: RpgMakerTilesetProfile;
  tiles: TilesetTile[];
};

export type MapObject = {
  id: Id;
  mapId: Id;
  layerId: Id;
  kind: "asset" | "location_marker" | "route_path" | "region_boundary";
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  linkedNodeId?: Id;
  targetMapId?: Id;
  note?: string;
};

export type MapSnapshot = {
  maps: MapDocument[];
  layers: MapLayer[];
  tilesets: Tileset[];
  tiles: Record<Id, TileCell[]>;
  objects: MapObject[];
  activeMapId: Id;
};

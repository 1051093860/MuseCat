# @syousetu/narrative-views

Mock-first Next/React view package for MuseCat / Syousetu Studio.

Workspaces:
- StoryGraphStudio
- MapEditorStudio
- CharacterRelationStudio
- ConsistencyReviewStudio

All edits produce local patches first. The demo applies patches in memory.

## Map editor RPG Maker-like pass

This package includes a first RPG Maker-like mapping pass for the map editor:

- left-side tile palette with A/B/C/D/E/R style tabs;
- draggable multi-cell brush selection in the palette;
- pencil, rectangle, flood fill, eraser, eyedropper, event, region, and pan tools;
- stroke transaction support through `update_tiles_bulk` / `erase_tiles_bulk` patches;
- simple undo / redo stack at the studio state level;
- right-click map eyedropper, middle-click pan, wheel zoom;
- region IDs stored as `region:<id>` tile values, intended for the region/collision layer;
- lightweight autotile edge preview for tiles marked `autotile`.

Region tiles reuse the existing tile storage model so the prototype stays compatible with the current mock data shape. A later runtime/editor pass can split regions into a dedicated map metadata table.

## Map editor update: MageCity default tileset

This build uses `apps/web/public/mock-tilesets/magecity_1.png` as the default map palette. The sheet is treated as an RPG Maker XP-style 256px-wide image and sliced into 32×32 tiles.

The old event-placement workflow has been removed from the map editor UI. The map now supports placing story-graph nodes whose kind is `location` as draggable location pins on top of the tile map.

## Local Node Search

`src/core/search/localNodeSearch.ts` 提供纯前端节点搜索：

- 中文 substring / 多关键词 AND 匹配
- 拼音全拼匹配
- 拼音首字母匹配
- 标签、摘要、结构化 props 匹配
- 本地排序评分，不依赖后端或 AI

依赖：`pinyin-pro`。

---

## 在 MuseCat 主工程中的接入方式

该包现在作为主工程 workspace package 使用：

```txt
@syousetu/narrative-views
```

主 Web 通过以下路由接入：

```txt
/works/[workId]/views/story-graph
/works/[workId]/views/timeline
/works/[workId]/views/character-relations
/works/[workId]/views/review
```

地图编辑器代码保留，但主入口暂时显示“未开放”。地图数据当前不进入 AI 使用链路。

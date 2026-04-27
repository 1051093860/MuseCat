"use client";

import { useCallback } from "react";
import { Container, Graphics } from "pixi.js";
import type { CharacterRelationSnapshot, NarrativeSelection } from "../core/types";
import { PixiCanvasHost } from "../pixi/PixiCanvasHost";
import { DESIGN_H, DESIGN_W, clearStage, color, fitContainer, makeText } from "../pixi/pixiHelpers";

const colors: Record<string, string> = {
  blood: "#ef4444",
  ally: "#22c55e",
  enemy: "#f97316",
  trust: "#14b8a6",
  hatred: "#dc2626",
  power: "#a855f7",
  trade: "#f59e0b",
  knowledge: "#60a5fa",
  love: "#ec4899",
  shared_experience: "#94a3b8"
};

export function CharacterRelationCanvas({
  snapshot,
  selected,
  relationshipKinds,
  onSelect
}: {
  snapshot: CharacterRelationSnapshot;
  selected: NarrativeSelection;
  relationshipKinds: string[];
  onSelect: (s: NarrativeSelection) => void;
}) {
  const render = useCallback((app: import("pixi.js").Application) => {
    const root = new Container();
    app.stage.addChild(root);

    const draw = () => {
      clearStage(root);
      fitContainer(root, app.renderer.width, app.renderer.height);
      drawRelations(root, snapshot, selected, relationshipKinds, onSelect);
    };

    app.stage.on("nv:resize", draw);
    draw();

    return () => {
      app.stage.off("nv:resize", draw);
      root.destroy({ children: true });
    };
  }, [snapshot, selected, relationshipKinds, onSelect]);

  return <PixiCanvasHost className="nv-pixi-host" onReady={render} />;
}

function drawRelations(
  root: Container,
  snapshot: CharacterRelationSnapshot,
  selected: NarrativeSelection,
  relationshipKinds: string[],
  onSelect: (s: NarrativeSelection) => void
) {
  const chars = [...snapshot.characters, ...snapshot.groups];
  const charById = new Map(chars.map((c) => [c.id, c]));
  const showAll = relationshipKinds.length === 0;

  const bg = new Graphics();
  bg.rect(0, 0, DESIGN_W, DESIGN_H).fill({ color: 0x07101a });
  bg.eventMode = "static";
  bg.on("pointertap", () => onSelect({ kind: "empty" }));
  root.addChild(bg);

  const nebula = new Graphics();
  nebula.circle(520, 340, 340).fill({ color: 0x1e3a8a, alpha: 0.06 });
  root.addChild(nebula);

  for (const r of snapshot.relationships.filter((rel) => showAll || relationshipKinds.includes(rel.kind))) {
    const s = charById.get(r.source);
    const t = charById.get(r.target);
    if (!s || !t) continue;
    const active = selected.kind === "relationship" && selected.relationshipId === r.id;
    const c = color(colors[r.kind], 0x64748b);
    const g = new Graphics();
    const alpha = r.status === "hidden" ? 0.22 : active ? 1 : 0.78;
    g.moveTo(s.x, s.y).lineTo(t.x, t.y).stroke({
      color: active ? 0xfacc15 : c,
      width: active ? 4 : Math.max(1.5, Math.abs(r.strength) / 1.25),
      alpha
    });
    if (r.status === "historical" || r.status === "broken") {
      // draw an additional dotted hint at the middle for historical/broken relations
      const mx = (s.x + t.x) / 2;
      const my = (s.y + t.y) / 2;
      g.circle(mx, my, 4).fill({ color: c, alpha: 0.75 });
    }
    g.eventMode = "static";
    g.cursor = "pointer";
    g.on("pointertap", (ev) => {
      ev.stopPropagation();
      onSelect({ kind: "relationship", relationshipId: r.id });
    });
    root.addChild(g);

    const label = makeText(r.label, (s.x + t.x) / 2, (s.y + t.y) / 2 - 18, { size: 12, color: active ? 0xfacc15 : c, weight: "700", align: "center" });
    root.addChild(label);
  }

  for (const c of chars) {
    const active = selected.kind === "character" && selected.characterNodeId === c.id;
    const group = new Container();
    group.position.set(c.x, c.y);
    group.eventMode = "static";
    group.cursor = "pointer";
    group.on("pointertap", (ev) => {
      ev.stopPropagation();
      onSelect({ kind: "character", characterNodeId: c.id });
    });

    const stroke = active ? 0x60a5fa : color(c.props?.color as string | undefined, 0x64748b);
    const outer = new Graphics();
    outer.circle(0, 0, active ? 38 : 32).fill({ color: 0x111827, alpha: 0.95 }).stroke({ color: stroke, width: active ? 3 : 2 });
    group.addChild(outer);
    const inner = new Graphics();
    inner.circle(0, 0, 23).fill({ color: color(c.props?.color as string | undefined, 0x64748b), alpha: 0.85 });
    group.addChild(inner);
    group.addChild(makeText(c.kind === "organization" ? "组" : "人", 0, -8, { size: 15, color: 0xffffff, weight: "700", align: "center" }));
    group.addChild(makeText(c.shortTitle ?? c.title, 0, 42, { size: 13, color: 0xe2e8f0, weight: "700", align: "center" }));
    group.addChild(makeText(c.subtitle ?? "", 0, 59, { size: 11, color: 0x94a3b8, align: "center" }));
    root.addChild(group);
  }
}

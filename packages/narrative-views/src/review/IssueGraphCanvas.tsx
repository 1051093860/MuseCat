"use client";

import { useCallback } from "react";
import { Container, Graphics } from "pixi.js";
import type { GraphSnapshot, ReviewIssue } from "../core/types";
import { PixiCanvasHost } from "../pixi/PixiCanvasHost";
import { DESIGN_H, DESIGN_W, clearStage, color, fitContainer, makeText, roundedPanel } from "../pixi/pixiHelpers";

const sevColor: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#22c55e"
};

export function IssueGraphCanvas({ graph, issue }: { graph: GraphSnapshot; issue?: ReviewIssue }) {
  const render = useCallback((app: import("pixi.js").Application) => {
    const root = new Container();
    app.stage.addChild(root);

    const draw = () => {
      clearStage(root);
      fitContainer(root, app.renderer.width, app.renderer.height);
      drawIssueGraph(root, graph, issue);
    };

    app.stage.on("nv:resize", draw);
    draw();

    return () => {
      app.stage.off("nv:resize", draw);
      root.destroy({ children: true });
    };
  }, [graph, issue]);

  return <PixiCanvasHost className="nv-pixi-host" onReady={render} />;
}

function drawIssueGraph(root: Container, graph: GraphSnapshot, issue?: ReviewIssue) {
  const bg = new Graphics();
  bg.rect(0, 0, DESIGN_W, DESIGN_H).fill({ color: 0x07101a });
  root.addChild(bg);

  const cx = 560;
  const cy = 360;
  const related = new Set(issue?.involvedNodeIds ?? []);
  const nodes = graph.nodes.filter((n) => related.has(n.id));

  if (issue) {
    const c = color(sevColor[issue.severity], 0xef4444);
    const core = new Graphics();
    core.circle(cx, cy, 78).fill({ color: 0x2b1114, alpha: 0.96 }).stroke({ color: c, width: 3 });
    root.addChild(core);
    root.addChild(makeText(`⚠ ${issue.title}`, cx, cy - 22, { size: 14, color: 0xfee2e2, weight: "700", align: "center" }));
    root.addChild(makeText(`${issue.type} / ${issue.severity}`, cx, cy + 6, { size: 12, color: 0xfecaca, align: "center" }));
    root.addChild(makeText(issue.status, cx, cy + 27, { size: 11, color: 0xfca5a5, align: "center" }));
  } else {
    root.addChild(makeText("选择左侧问题查看问题子图", cx, cy, { size: 16, color: 0x94a3b8, weight: "700", align: "center" }));
  }

  nodes.forEach((n, i) => {
    const angle = (i / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * 285;
    const y = cy + Math.sin(angle) * 200;
    const line = new Graphics();
    line.moveTo(cx, cy).lineTo(x, y).stroke({ color: 0x64748b, width: 1.5, alpha: 0.55 });
    root.addChild(line);
    const card = roundedPanel(x - 78, y - 26, 156, 52, 12, 0x111827, color(n.props?.color as string | undefined, 0x64748b), 1.5, 0.95);
    root.addChild(card);
    root.addChild(makeText(n.shortTitle ?? n.title, x, y - 12, { size: 13, color: 0xe2e8f0, weight: "700", align: "center" }));
    root.addChild(makeText(n.kind, x, y + 8, { size: 11, color: 0x94a3b8, align: "center" }));
  });
}

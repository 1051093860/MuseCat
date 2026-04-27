import { Container, Graphics, Text } from "pixi.js";

export const DESIGN_W = 1120;
export const DESIGN_H = 760;

export function color(input: string | undefined, fallback = 0x64748b): number {
  if (!input) return fallback;
  if (input.startsWith("#")) return Number.parseInt(input.slice(1), 16);
  const named: Record<string, number> = {
    red: 0xef4444,
    green: 0x22c55e,
    blue: 0x3b82f6,
    yellow: 0xeab308,
    purple: 0x8b5cf6,
    slate: 0x64748b
  };
  return named[input] ?? fallback;
}

export function fitContainer(root: Container, width: number, height: number) {
  const scale = Math.min(width / DESIGN_W, height / DESIGN_H);
  root.scale.set(scale);
  root.position.set((width - DESIGN_W * scale) / 2, (height - DESIGN_H * scale) / 2);
}

export function makeText(text: string, x: number, y: number, options: { size?: number; color?: number; weight?: "normal" | "600" | "700"; align?: CanvasTextAlign } = {}) {
  const t = new Text({
    text,
    style: {
      fill: options.color ?? 0xe5eefb,
      fontSize: options.size ?? 12,
      fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
      fontWeight: options.weight ?? "normal",
      align: options.align ?? "left"
    }
  });
  t.position.set(x, y);
  if (options.align === "center") t.anchor.set(0.5, 0);
  return t;
}

export function roundedPanel(x: number, y: number, w: number, h: number, radius: number, fill: number, stroke: number, strokeWidth = 1, alpha = 1) {
  const g = new Graphics();
  g.roundRect(x, y, w, h, radius).fill({ color: fill, alpha }).stroke({ color: stroke, width: strokeWidth, alpha: 1 });
  return g;
}

export function clearStage(root: Container) {
  for (const child of [...root.children]) {
    child.destroy({ children: true });
  }
  root.removeChildren();
}

import type { StylePreset, StyleSystem } from "./types";
import { inkStyle } from "./ink";
import { paperStyle } from "./paper";
import { studioStyle } from "./studio";

export const styleSystems: Record<StylePreset, StyleSystem> = {
  paper: paperStyle,
  ink: inkStyle,
  studio: studioStyle,
};

export function getStyleSystem(preset: StylePreset): StyleSystem {
  return styleSystems[preset];
}
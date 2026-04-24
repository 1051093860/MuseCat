import { StubAgent } from "./base.js";
import type { AgentDefinition, UIServiceInput, UIServiceOutput } from "../types.js";

/**
 * UIServiceAgent guides UI operations only.
 *
 * It may read DOM/UI state and emit UI commands such as highlight/open panel.
 * It must not modify story graph or chapter outline data.
 */
export class UIServiceAgent extends StubAgent<UIServiceInput, UIServiceOutput> {
  readonly definition: AgentDefinition = {
    name: "UIServiceAgent",
    group: "ui",
    description: "UI help agent. Reads UI state, highlights DOM/UI elements and guides workflows without changing story data.",
    permissions: ["read_ui_state", "highlight_ui", "write_ui_state"],
    defaultModelTier: "cheap",
    writes: "none",
    requiresHumanConfirmation: false,
  };
}

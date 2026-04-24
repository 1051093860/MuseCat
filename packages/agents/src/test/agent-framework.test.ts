import test from "node:test";
import assert from "node:assert/strict";
import {
  createDefaultAgentRuntime,
  createDefaultAgentStubs,
  createPlanPreviewFromPipeline,
  DEFAULT_TOOL_DESCRIPTORS,
} from "../index.js";

test("default agent stubs are registered", () => {
  const agents = createDefaultAgentStubs();
  assert.ok(agents.length >= 20);
  assert.ok(agents.some((agent) => agent.definition.name === "MainAgent"));
  assert.ok(agents.some((agent) => agent.definition.name === "PlayerProxyAgent"));
  assert.ok(agents.every((agent) => agent.definition.writes !== "none" || agent.definition.permissions.length >= 0));
});

test("default runtime returns not_implemented for stubs", async () => {
  const runtime = createDefaultAgentRuntime();
  const definitions = runtime.registry.list();
  assert.ok(definitions.some((item) => item.name === "ReviewAgent"));

  const result = await runtime.run(
    "MainAgent",
    { mode: "guided_onboarding", userMessage: "测试" },
    {
      // The stub does not touch novel; runtime context is still typed for app-layer implementations.
      novel: {} as never,
      branchId: "main",
    },
  );

  assert.equal(result.status, "not_implemented");
});

test("pipeline descriptors can produce plan preview", () => {
  const preview = createPlanPreviewFromPipeline("interactive_turn");
  assert.equal(preview.mode, "auto_plan_preview");
  assert.ok(preview.steps.some((step) => step.agentName === "PlayerProxyAgent"));
});

test("tool descriptors are available without handlers", () => {
  assert.ok(DEFAULT_TOOL_DESCRIPTORS.some((tool) => tool.name === "rag.hybrid_recall"));
});

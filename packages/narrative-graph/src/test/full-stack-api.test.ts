import test from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { createNovelStorage, initializeCatalog, openNovel } from "../index.js";

const url = process.env.TEST_DATABASE_URL;

function vec(dim: number, seed = 1): number[] {
  return Array.from({ length: dim }, (_, i) => Number(Math.sin((i + 1) * seed).toFixed(6)));
}

test("full stack data API flow", { skip: !url }, async () => {
  const pool = new Pool({ connectionString: url });
  await initializeCatalog(pool);
  const created = await createNovelStorage(pool, { title: "Full Stack API Test Novel" });
  const novel = await openNovel(pool, { novelId: created.id, branch: "main" });

  const noah = await novel.graph.createCharacter({ name: "诺亚", summary: "胆小但好奇的调查者", roles: ["protagonist"] }) as any;
  const room = await novel.graph.createLocation({ name: "钟楼旧房间", summary: "潮湿、封闭的旧房间" }) as any;
  const gear = await novel.graph.createObject({ name: "断裂齿轮", roles: ["key_item", "clue"] }) as any;
  const truth = await novel.graph.createProposition({ name: "断裂齿轮与坠亡机关有关", subtype: "secret", truthStatus: "true", canonical: true }) as any;

  await novel.graph.edges.create({ sourceNodeId: noah.id, edgeType: "located_in", targetNodeId: room.id });
  await novel.graph.edges.create({ sourceNodeId: gear.id, edgeType: "supports", targetNodeId: truth.id, retrievalWeight: 1.3 });
  const reverse = await novel.graph.edges.listEffective({ nodeId: truth.id });
  assert.ok(reverse.some((edge: any) => edge.effectiveEdgeType === "supported_by"));

  const scope = await novel.scopes.create({ locationNodeId: room.id, storyStart: 1, storyEnd: 2, storyLabel: "雨夜钟楼" });
  const event = await novel.events.create({
    title: "旧房间调查",
    eventType: "exploration",
    granularity: "scene",
    scopeId: scope.id,
    markdown: `@[诺亚](node:${noah.id}) 在 @[钟楼旧房间](node:${room.id}) 注意到 @[断裂齿轮](node:${gear.id})。`,
  }) as any;
  await novel.events.addOutcome({ eventNodeId: event.node.id, outcomeKind: "object_attention", targetNodeId: gear.id, summary: "诺亚注意到齿轮。" });
  const refs = await novel.text.findReferences({ refKind: "node", refId: gear.id });
  assert.equal(refs.length, 1);

  const outlineSet = await novel.outlines.createSet({ title: "主线章节大纲" });
  const chapter = await novel.outlines.chapters.create({ outlineSetId: outlineSet.id, chapterIndex: 1, title: "雨夜钟楼", constraints: ["不要提前揭示真相"] });
  const scene1 = await novel.outlines.scenes.create({ chapterOutlineId: chapter.id, sceneIndex: 1, title: "旧房间调查", sensoryFocus: ["雨声", "钟摆声"] });
  const scene2 = await novel.outlines.scenes.create({ chapterOutlineId: chapter.id, sceneIndex: 2, title: "走廊异常声" });
  await novel.outlines.transitions.create({ chapterOutlineId: chapter.id, fromSceneOutlineId: scene1.id, toSceneOutlineId: scene2.id, transitionType: "sensory_cue", description: "门外钟声打断调查。", continuityNotes: ["不要硬切"], forbiddenJumps: ["不要直接到事故现场"] });
  await novel.outlines.scenes.bindNode({ sceneOutlineId: scene1.id, nodeId: noah.id, role: "primary_character", usage: "must_use" });
  await novel.outlines.scenes.addOutcome({ sceneOutlineId: scene1.id, outcomeKind: "object_attention", targetNodeId: gear.id, summary: "齿轮被注意到。" });

  const overlay = await novel.interactive.createChapterOverlay({ baseChapterOutlineId: chapter.id, interactionMode: "free_exploration", allowedPlayerFreedom: "high", failForwardPolicy: "director_guided" });
  const sceneOverlay = await novel.interactive.createSceneOverlay({ baseSceneOutlineId: scene1.id, idleHandling: { repeatedActionThreshold: 3 } });
  await novel.interactive.addDirectorRule({ interactiveChapterOverlayId: overlay.id, sceneOverlayId: sceneOverlay.id, name: "停滞时用钟声打断", trigger: { repeatedLowValueActionsGte: 3 }, action: { actionType: "sensory_interrupt" } });

  const session = await novel.sessions.start({ sessionKind: "guided_onboarding", title: "测试向导", primaryAgent: "MainAgent" });
  const turn = await novel.sessions.addTurn({ sessionId: session.id, speaker: "user", userMessage: "我想写钟楼开头。" });
  const proposal = await novel.proposals.create({ sessionId: session.id, turnId: turn.id, proposalDomain: "story_graph", proposalKind: "create_edge", title: "补充关系", proposedPatch: { edges: [] } });
  await novel.proposals.decide({ proposalId: proposal.id, decision: "keep_as_draft" });

  const run = await novel.assistant.runs.start({ sessionId: session.id, agentName: "WorldAgent", runKind: "world_simulate", input: { markdown: `@[钟楼旧房间](node:${room.id})`, json: { sceneId: scene1.id } } });
  await novel.assistant.runs.logContext({ runId: run.id, snapshotKind: "scene_context", includedNodeIds: [noah.id, room.id, gear.id] });
  await novel.assistant.runs.logToolCall({ runId: run.id, toolName: "structural_recall", inputJson: {}, outputJson: { nodeIds: [noah.id] } });
  const finishedRun = await novel.assistant.runs.finish({ runId: run.id, output: { markdown: "房间里只有雨声和钟摆声。" } });
  assert.equal(finishedRun.status, "completed");

  const item = await novel.rag.upsertItem({ collectionKey: "character_memory", targetKind: "manual_memory", targetId: noah.id, ownerNodeId: noah.id, scopeId: scope.id, content: "诺亚害怕突然响起的钟声。" });
  await novel.rag.upsertEmbedding({ ragItemId: item.id, modelKey: "test-embedding-1024", dimensions: 1024, embedding: vec(1024, 1), contentHash: item.contentHash });
  const rag = await novel.rag.vectorSearch({ collectionKeys: ["character_memory"], embedding: vec(1024, 1), dimensions: 1024, topK: 1, filters: { ownerNodeId: noah.id } });
  assert.ok(rag.items[0]);

  const playSession = await novel.play.start({ branchId: created.mainBranchId, controlledCharacterNodeId: noah.id, mode: "free_play", currentScopeId: scope.id });
  const playTurn = await novel.play.addTurn({ sessionId: playSession.id, controlledCharacterNodeId: noah.id, rawPlayerInputMarkdown: "我继续翻抽屉。", currentScopeId: scope.id, currentSceneOutlineId: scene1.id, currentEventNodeId: event.node.id });
  const finishedTurn = await novel.play.finishTurn({ playTurnId: playTurn.id, normalizedAction: { type: "inspect" }, legality: "valid", accepted: true, finalResponseMarkdown: "抽屉底部有一道新鲜划痕。" });
  assert.equal(finishedTurn.accepted, true);

  await pool.end();
});

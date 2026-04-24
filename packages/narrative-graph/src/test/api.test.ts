import test from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { createNovelStorage, initializeCatalog, openNovel } from "../index.js";

const url = process.env.TEST_DATABASE_URL;

test("database-backed API smoke test", { skip: !url }, async () => {
  const pool = new Pool({ connectionString: url });
  await initializeCatalog(pool);
  const created = await createNovelStorage(pool, { title: "API Smoke Test" });
  const novel = await openNovel(pool, { novelId: created.id });

  const noah = await novel.graph.createCharacter({ name: "诺亚", summary: "胆小的调查者" }) as any;
  assert.equal(noah.name, "诺亚");

  const room = await novel.graph.createLocation({ name: "钟楼旧房间" }) as any;
  const edge = await novel.graph.edges.create({ sourceNodeId: noah.id, edgeType: "located_in", targetNodeId: room.id }) as any;
  assert.equal(edge.edgeType, "located_in");

  const effective = await novel.graph.edges.listEffective({ nodeId: room.id });
  assert.ok(effective.some(e => e.effectiveEdgeType === "contains_location"));

  const event = await novel.events.create({ title: "旧房间调查", eventType: "exploration", markdown: `@[诺亚](node:${noah.id}) 在 @[钟楼旧房间](node:${room.id}) 调查。` }) as any;
  assert.equal(event.node.name, "旧房间调查");

  const refs = await novel.text.findReferences({ refKind: "node", refId: noah.id });
  assert.equal(refs.length, 1);

  const set = await novel.outlines.createSet({ title: "默认大纲" });
  const chapter = await novel.outlines.chapters.create({ outlineSetId: set.id, chapterIndex: 1, title: "第一章" });
  const scene = await novel.outlines.scenes.create({ chapterOutlineId: chapter.id, sceneIndex: 1, title: "旧房间" });
  await novel.outlines.scenes.bindNode({ sceneOutlineId: scene.id, nodeId: noah.id, role: "primary_character", usage: "must_use" });

  const item = await novel.rag.upsertItem({ collectionKey: "character_memory", targetKind: "character_memory_chunk", targetId: noah.id, ownerNodeId: noah.id, content: "诺亚害怕突然响起的钟声。" });
  assert.ok(item.id);

  const session = await novel.sessions.start({ sessionKind: "free_play", title: "自由游玩" });
  const turn = await novel.play.addTurn({ sessionId: session.id, controlledCharacterNodeId: noah.id, rawPlayerInputMarkdown: "我继续翻抽屉。" });
  await novel.play.finishTurn({ playTurnId: turn.id, finalResponseMarkdown: "抽屉底部有一道新鲜划痕。" });

  await pool.end();
});

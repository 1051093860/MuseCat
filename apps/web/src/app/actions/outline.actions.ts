"use server";

import { getNovelStore } from "@/server/narrative/novelStore";

export async function createBasicChapterAction(input: {
  novelId: string;
  branch?: string;
  title: string;
  summary?: string;
  sceneTitle?: string;
}) {
  const novel = await getNovelStore({ novelId: input.novelId, branch: input.branch });
  const outlineSet = await novel.outlines.createSet({ title: "默认章节大纲" });
  const chapter = await novel.outlines.chapters.create({
    outlineSetId: outlineSet.id,
    chapterIndex: 1,
    title: input.title,
    summary: input.summary,
  });
  const scene = await novel.outlines.scenes.create({
    chapterOutlineId: chapter.id,
    sceneIndex: 1,
    title: input.sceneTitle ?? "开场场景",
    summary: input.summary,
  });

  return { outlineSet, chapter, scene };
}

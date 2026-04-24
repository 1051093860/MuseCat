"use server";

import { getNovelStore } from "@/server/narrative/novelStore";

export async function createCharacterAction(input: {
  novelId: string;
  branch?: string;
  name: string;
  summary?: string;
  roles?: string[];
  props?: Record<string, unknown>;
}) {
  const novel = await getNovelStore({ novelId: input.novelId, branch: input.branch });
  return novel.graph.createCharacter(
    {
      name: input.name,
      summary: input.summary,
      roles: input.roles,
      props: input.props,
    },
    {
      actor: { kind: "human" },
      commitMessage: `Create character ${input.name}`,
    },
  );
}

export async function createLocationAction(input: {
  novelId: string;
  branch?: string;
  name: string;
  summary?: string;
}) {
  const novel = await getNovelStore({ novelId: input.novelId, branch: input.branch });
  return novel.graph.createLocation(
    {
      name: input.name,
      summary: input.summary,
    },
    {
      actor: { kind: "human" },
      commitMessage: `Create location ${input.name}`,
    },
  );
}

export async function createObjectAction(input: {
  novelId: string;
  branch?: string;
  name: string;
  summary?: string;
  roles?: string[];
}) {
  const novel = await getNovelStore({ novelId: input.novelId, branch: input.branch });
  return novel.graph.createObject(
    {
      name: input.name,
      summary: input.summary,
      roles: input.roles,
    },
    {
      actor: { kind: "human" },
      commitMessage: `Create object ${input.name}`,
    },
  );
}

export async function createEventAction(input: {
  novelId: string;
  branch?: string;
  title: string;
  eventType: string;
  markdown?: string;
}) {
  const novel = await getNovelStore({ novelId: input.novelId, branch: input.branch });
  return novel.events.create(
    {
      title: input.title,
      eventType: input.eventType,
      markdown: input.markdown,
    },
    {
      actor: { kind: "human" },
      commitMessage: `Create event ${input.title}`,
    },
  );
}

export async function graphPreviewAction(input: {
  novelId: string;
  branch?: string;
}) {
  const novel = await getNovelStore({ novelId: input.novelId, branch: input.branch });
  return novel.graph.preview({});
}

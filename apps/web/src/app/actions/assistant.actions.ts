"use server";

import { getNovelStore } from "@/server/narrative/novelStore";

export async function startAuthoringSessionAction(input: {
  novelId: string;
  branch?: string;
  sessionKind: string;
  title?: string;
  primaryAgent?: string;
  userIntent?: string;
}) {
  const novel = await getNovelStore({ novelId: input.novelId, branch: input.branch });
  return novel.sessions.start({
    sessionKind: input.sessionKind,
    title: input.title,
    primaryAgent: input.primaryAgent,
    userIntent: input.userIntent,
    branchId: novel.branchId,
  });
}

export async function addAssistantMessageAction(input: {
  novelId: string;
  branch?: string;
  sessionId?: string;
  role: "user" | "assistant" | "system" | "agent" | "tool" | "admin";
  agentName?: string;
  content?: string;
  contentJson?: unknown;
}) {
  const novel = await getNovelStore({ novelId: input.novelId, branch: input.branch });
  return novel.assistant.messages.add({
    sessionId: input.sessionId,
    branchId: novel.branchId,
    role: input.role,
    agentName: input.agentName,
    content: input.content,
    contentJson: input.contentJson,
  });
}

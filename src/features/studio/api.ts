import type {
  AgentReplyInput,
  AgentReplyPayload,
  StudioProjectPayload,
} from "@/features/studio/types";

export async function fetchStudioProject(workId: string): Promise<StudioProjectPayload> {
  const response = await fetch(`/api/studio/${workId}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("加载 Studio 数据失败");
  }
  return response.json();
}

export async function sendHelperAgentMessage(
  workId: string,
  input: AgentReplyInput,
): Promise<AgentReplyPayload> {
  const response = await fetch(`/api/studio/${workId}/agent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error("发送 Helper Agent 消息失败");
  }

  return response.json();
}

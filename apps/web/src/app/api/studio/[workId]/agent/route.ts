import { NextResponse } from "next/server";
import { buildAgentReply } from "@/features/studio/mockData";
import type { AgentReplyInput } from "@/features/studio/types";

export async function POST(
  request: Request,
  context: { params: Promise<{ workId: string }> },
) {
  const { workId } = await context.params;
  const body = (await request.json()) as AgentReplyInput;
  const message = buildAgentReply(workId, body);
  return NextResponse.json({ message });
}

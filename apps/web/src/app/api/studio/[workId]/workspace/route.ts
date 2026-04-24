import { NextResponse } from "next/server";
import { updateStudioWorkspace } from "@/features/studio/mockData";
import type { StudioWorkspaceUpdateInput } from "@/features/studio/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ workId: string }> },
) {
  const { workId } = await context.params;
  const body = (await request.json()) as StudioWorkspaceUpdateInput;
  const payload = updateStudioWorkspace(workId, body.workspace);
  return NextResponse.json({ workspace: payload.workspace });
}

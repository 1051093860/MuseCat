import { NextResponse } from "next/server";
import { getStudioProject } from "@/features/studio/mockData";

export async function GET(
  _request: Request,
  context: { params: Promise<{ workId: string }> },
) {
  const { workId } = await context.params;
  return NextResponse.json(getStudioProject(workId));
}

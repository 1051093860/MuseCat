import { StudioPage } from "@/components/author/StudioPage/StudioPage";

export default async function WorkStudioPage({
  params,
}: {
  params: Promise<{ workId: string }>;
}) {
  const { workId } = await params;
  return <StudioPage workId={workId} />;
}

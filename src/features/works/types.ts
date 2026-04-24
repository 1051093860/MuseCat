export type WorkStatus =
  | "idea"
  | "outline"
  | "drafting"
  | "review"
  | "completed"
  | "archived";

export interface WorkListItem {
  id: string;
  title: string;
  summary: string;
  coverUrl?: string | null;
  status: WorkStatus;
  updatedAt: string;
  wordCount: number;
  chapterCount: number;
  tags: string[];
  progress: number;
  currentNodeLabel?: string;
}
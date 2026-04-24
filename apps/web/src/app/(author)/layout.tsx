import { AuthorShell } from "@/components/ui/AuthorShell/AuthorShell";

export default function AuthorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthorShell>{children}</AuthorShell>;
}
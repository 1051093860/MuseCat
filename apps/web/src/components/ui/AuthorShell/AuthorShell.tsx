"use client";

import { AppShell } from "@mantine/core";
import { Topbar } from "@/components/ui/Topbar/Topbar";
import { useStyleSystem } from "@/components/ui/StyleProvider/StyleProvider";

export function AuthorShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { style } = useStyleSystem();

  return (
    <AppShell header={{ height: style.layout.topbarHeight }} padding={0}>
      <AppShell.Header>
        <Topbar />
      </AppShell.Header>

      <AppShell.Main
        style={{
          minHeight: "100vh",
          background: style.colors.pageBg,
        }}
      >
        {children}
      </AppShell.Main>
    </AppShell>
  );
}
"use client";

import { Container, SimpleGrid, Stack } from "@mantine/core";
import type { WorkListItem } from "@/features/works/types";
import { BookshelfToolbar } from "@/components/author/BookshelfToolbar/BookshelfToolbar";
import { WorkCard } from "@/components/author/WorkCard/WorkCard";
import { EmptyState } from "@/components/ui/EmptyState/EmptyState";
import { useStyleSystem } from "@/components/ui/StyleProvider/StyleProvider";
import { useUiPreferencesStore } from "@/stores/uiPreferencesStore";

export function BookshelfPage({ works }: { works: WorkListItem[] }) {
  const { style, cssVars } = useStyleSystem();
  const density = useUiPreferencesStore((s) => s.bookshelfDensity);

  return (
    <div style={cssVars}>
      <Container size="lg" py={density === "comfortable" ? 28 : 20}>
        <Stack gap={density === "comfortable" ? "lg" : "md"}>
          <BookshelfToolbar />

          {works.length === 0 ? (
            <EmptyState
              title="你的书架还是空的"
              description="先创建一部作品，从设定、提纲到正文开始你的故事。"
              actionLabel="新建第一部小说"
            />
          ) : (
            <SimpleGrid
              cols={{ base: 1, sm: 2, lg: 3 }}
              spacing={density === "comfortable" ? "lg" : "md"}
              verticalSpacing={density === "comfortable" ? "lg" : "md"}
            >
              {works.map((work) => (
                <WorkCard key={work.id} work={work} />
              ))}
            </SimpleGrid>
          )}
        </Stack>
      </Container>
    </div>
  );
}
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ActionIcon,
  Badge,
  Divider,
  Group,
  Loader,
  ScrollArea,
  SegmentedControl,
  Slider,
  Stack,
  Tabs,
  Text,
  Textarea,
  Tooltip,
} from "@mantine/core";
import {
  IconBinaryTree2,
  IconBooks,
  IconBraces,
  IconCalendarTime,
  IconChevronRight,
  IconMap2,
  IconMessage2,
  IconRefresh,
  IconSparkles,
  IconUser,
} from "@tabler/icons-react";
import { useStyleSystem } from "@/components/ui/StyleProvider/StyleProvider";
import { EmptyState } from "@/components/ui/EmptyState/EmptyState";
import { StoryGraphEditor } from "@/components/author/StudioPage/graph/StoryGraphEditor";
import { fetchStudioProject, sendHelperAgentMessage } from "@/features/studio/api";
import type {
  AgentContextSnapshot,
  AgentMessage,
  CharacterSummary,
  CharacterViewState,
  GraphViewState,
  MapViewState,
  OutlineViewState,
  ResourceViewStateMap,
  StudioProjectPayload,
  StudioResource,
  StudioViewType,
  TimelineViewState,
} from "@/features/studio/types";

const VIEW_LABELS: Record<StudioViewType, string> = {
  graph: "Graph",
  timeline: "Timeline",
  map: "Map",
  characters: "Characters",
  outline: "Outline",
};

function viewIcon(view: StudioViewType) {
  switch (view) {
    case "graph":
      return <IconBraces size={14} />;
    case "timeline":
      return <IconCalendarTime size={14} />;
    case "map":
      return <IconMap2 size={14} />;
    case "characters":
      return <IconUser size={14} />;
    default:
      return <IconBooks size={14} />;
  }
}

function shallowEqualViewStateMap(a?: ResourceViewStateMap, b?: ResourceViewStateMap) {
  return JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});
}

function buildContextSnapshot(
  projectId: string,
  resource: StudioResource | undefined,
  activeView: StudioViewType,
  selectedIds: string[] = [],
): AgentContextSnapshot {
  return {
    projectId,
    resourceId: resource?.id,
    resourceKind: resource?.kind,
    activeView,
    selectedEntityIds: selectedIds,
    visibleRange: { mode: activeView },
  };
}

function SidebarSection({
  title,
  icon,
  items,
  activeId,
  onSelect,
}: {
  title: string;
  icon: React.ReactNode;
  items: StudioResource[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <Stack gap={4}>
      <Group gap={6} px={8}>
        {icon}
        <Text size="xs" c="dimmed" fw={700}>{title}</Text>
      </Group>
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <Group
            key={item.id}
            gap={8}
            px={8}
            py={6}
            style={{
              cursor: "pointer",
              borderRadius: 8,
              background: active ? "rgba(92,124,250,0.10)" : undefined,
              color: active ? "#364fc7" : undefined,
            }}
            onClick={() => onSelect(item.id)}
          >
            {item.kind === "story-outline" ? <IconBinaryTree2 size={14} /> : <IconBooks size={14} />}
            <Text size="sm" fw={active ? 700 : 500} truncate style={{ flex: 1 }}>{item.title}</Text>
          </Group>
        );
      })}
    </Stack>
  );
}

function TimelineView({
  events,
  state,
  onChange,
}: {
  events: StudioProjectPayload["storyData"]["timelineEvents"];
  state: TimelineViewState;
  onChange: (next: TimelineViewState) => void;
}) {
  return (
    <Stack gap="sm" h="100%" p="sm">
      <Group justify="space-between">
        <SegmentedControl
          size="xs"
          value={state.laneMode}
          onChange={(value) => onChange({ ...state, laneMode: value as TimelineViewState["laneMode"] })}
          data={[
            { label: "Time", value: "time" },
            { label: "Space", value: "space" },
            { label: "Char", value: "character" },
          ]}
        />
        <Text size="xs" c="dimmed">{state.rangeStart} - {state.rangeEnd}</Text>
      </Group>
      <ScrollArea type="auto" style={{ flex: 1 }}>
        <Stack gap={8}>
          {events.map((eventItem) => {
            const active = state.selectedEventId === eventItem.id;
            return (
              <div
                key={eventItem.id}
                onClick={() => onChange({ ...state, selectedEventId: eventItem.id })}
                style={{
                  padding: 10,
                  borderRadius: 8,
                  border: "1px solid var(--mantine-color-gray-3)",
                  background: active ? "rgba(92,124,250,0.08)" : "transparent",
                  cursor: "pointer",
                }}
              >
                <Group justify="space-between" align="flex-start">
                  <Stack gap={2} style={{ flex: 1 }}>
                    <Text size="sm" fw={600}>{eventItem.label}</Text>
                    <Text size="xs" c="dimmed">{eventItem.description}</Text>
                  </Stack>
                  <Badge size="xs" variant="light">{eventItem.timeLabel}</Badge>
                </Group>
              </div>
            );
          })}
        </Stack>
      </ScrollArea>
    </Stack>
  );
}

function MapView({
  regions,
  state,
  onChange,
}: {
  regions: StudioProjectPayload["storyData"]["mapRegions"];
  state: MapViewState;
  onChange: (next: MapViewState) => void;
}) {
  return (
    <Stack gap="sm" h="100%" p="sm">
      <Group justify="space-between">
        <Badge size="sm" variant="light">{state.activeLayer}</Badge>
        <Text size="xs" c="dimmed">zoom {state.zoom.toFixed(2)}</Text>
      </Group>
      <Slider min={0.8} max={2} step={0.05} value={state.zoom} onChange={(value) => onChange({ ...state, zoom: value })} />
      <Group grow align="stretch">
        {regions.map((region) => {
          const active = state.activeZoneId === region.id;
          return (
            <div
              key={region.id}
              onClick={() => onChange({ ...state, activeZoneId: region.id })}
              style={{
                minHeight: 220,
                padding: 12,
                borderRadius: 8,
                border: "1px solid var(--mantine-color-gray-3)",
                background: active ? "rgba(92,124,250,0.08)" : "transparent",
                cursor: "pointer",
              }}
            >
              <Stack gap={4}>
                <Group justify="space-between">
                  <Text size="sm" fw={600}>{region.name}</Text>
                  <Badge size="xs" variant="light">{region.zone}</Badge>
                </Group>
                <Text size="xs" c="dimmed">{region.description}</Text>
              </Stack>
            </div>
          );
        })}
      </Group>
    </Stack>
  );
}

function CharacterView({
  characters,
  state,
  onChange,
}: {
  characters: CharacterSummary[];
  state: CharacterViewState;
  onChange: (next: CharacterViewState) => void;
}) {
  const sorted = [...characters].sort((a, b) => state.sortBy === "name" ? a.name.localeCompare(b.name, "zh-Hans-CN") : 0);
  const selected = sorted.find((item) => item.id === state.selectedCharacterId) ?? sorted[0];

  return (
    <Group align="stretch" gap={0} style={{ height: "100%" }}>
      <div style={{ width: 280, borderRight: "1px solid var(--mantine-color-gray-3)", padding: 8 }}>
        <Stack gap="xs">
          <SegmentedControl
            size="xs"
            value={state.sortBy}
            onChange={(value) => onChange({ ...state, sortBy: value as CharacterViewState["sortBy"] })}
            data={[{ label: "Imp", value: "importance" }, { label: "Name", value: "name" }, { label: "Recent", value: "recent" }]}
          />
          <ScrollArea type="auto" style={{ flex: 1, height: "calc(100vh - 240px)" }}>
            <Stack gap={6}>
              {sorted.map((character) => (
                <Group
                  key={character.id}
                  px={8}
                  py={6}
                  onClick={() => onChange({ ...state, selectedCharacterId: character.id })}
                  style={{
                    cursor: "pointer",
                    borderRadius: 8,
                    background: state.selectedCharacterId === character.id ? "rgba(92,124,250,0.08)" : undefined,
                  }}
                >
                  <Stack gap={0} style={{ flex: 1 }}>
                    <Text size="sm" fw={600}>{character.name}</Text>
                    <Text size="xs" c="dimmed">{character.role}</Text>
                  </Stack>
                </Group>
              ))}
            </Stack>
          </ScrollArea>
        </Stack>
      </div>
      <div style={{ flex: 1, padding: 12 }}>
        {selected ? (
          <Stack gap="xs">
            <Text fw={700}>{selected.name}</Text>
            <Text size="sm" c="dimmed">{selected.role}</Text>
            <Divider />
            <Text size="sm" fw={600}>状态</Text>
            <Text size="sm">{selected.state}</Text>
            <Text size="sm" fw={600}>目标</Text>
            <Text size="sm">{selected.goal}</Text>
          </Stack>
        ) : (
          <Text size="sm" c="dimmed">暂无角色数据。</Text>
        )}
      </div>
    </Group>
  );
}

function ChapterOutlineView({
  outline,
  state,
  onChange,
}: {
  outline: StudioProjectPayload["storyData"]["chapterOutlines"][number] | undefined;
  state: OutlineViewState;
  onChange: (next: OutlineViewState) => void;
}) {
  if (!outline) {
    return <EmptyState title="暂无章节提纲" description="当前资源没有内容。" actionLabel="稍后补充" />;
  }

  return (
    <Tabs value={state.activeSection} onChange={(value) => value && onChange({ activeSection: value as OutlineViewState["activeSection"] })} style={{ height: "100%" }}>
      <Tabs.List>
        <Tabs.Tab value="goal">Goal</Tabs.Tab>
        <Tabs.Tab value="beats">Beats</Tabs.Tab>
        <Tabs.Tab value="notes">Notes</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="goal" pt="sm">
        <Text size="sm">{outline.premise}</Text>
      </Tabs.Panel>
      <Tabs.Panel value="beats" pt="sm">
        <Stack gap={8}>{outline.beatList.map((beat) => <div key={beat} style={{ padding: 10, borderRadius: 8, border: "1px solid var(--mantine-color-gray-3)" }}><Text size="sm">{beat}</Text></div>)}</Stack>
      </Tabs.Panel>
      <Tabs.Panel value="notes" pt="sm">
        <Text size="sm">{outline.risk}</Text>
      </Tabs.Panel>
    </Tabs>
  );
}

export function StudioPage({ workId }: { workId: string }) {
  const { cssVars, style } = useStyleSystem();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projectData, setProjectData] = useState<StudioProjectPayload | null>(null);
  const [agentDraft, setAgentDraft] = useState("");
  const [agentSending, setAgentSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchStudioProject(workId)
      .then((payload) => {
        if (cancelled) return;
        setProjectData(payload);
        setError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setError("无法获取当前作品的 Studio 数据。");
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [workId]);

  const grouped = useMemo(() => {
    const resources = projectData?.resources ?? [];
    return {
      story: resources.filter((item) => item.kind === "story-outline"),
      chapters: resources.filter((item) => item.kind === "chapter-outline"),
    };
  }, [projectData?.resources]);

  const activeResource = useMemo(() => {
    if (!projectData) return undefined;
    return projectData.resources.find((item) => item.id === projectData.workspace.activeResourceId) ?? projectData.resources[0];
  }, [projectData]);

  const activeView = activeResource && projectData
    ? projectData.workspace.activeViewByResourceId[activeResource.id] ?? activeResource.supportedViews[0]
    : "graph";

  function updateProject(updater: (current: StudioProjectPayload) => StudioProjectPayload) {
    setProjectData((current) => {
      if (!current) return current;
      const next = updater(current);
      return next === current ? current : next;
    });
  }

  function setActiveResource(resourceId: string) {
    updateProject((current) => (
      current.workspace.activeResourceId === resourceId
        ? current
        : { ...current, workspace: { ...current.workspace, activeResourceId: resourceId } }
    ));
  }

  function setActiveView(nextView: StudioViewType) {
    if (!activeResource) return;
    updateProject((current) => {
      const prevView = current.workspace.activeViewByResourceId[activeResource.id];
      if (prevView === nextView) return current;
      return {
        ...current,
        workspace: {
          ...current.workspace,
          activeViewByResourceId: {
            ...current.workspace.activeViewByResourceId,
            [activeResource.id]: nextView,
          },
        },
      };
    });
  }

  function patchViewState<K extends keyof ResourceViewStateMap>(key: K, next: NonNullable<ResourceViewStateMap[K]>) {
    if (!activeResource) return;
    updateProject((current) => {
      const prevMap = current.workspace.viewStatesByResourceId[activeResource.id] ?? {};
      const nextMap = { ...prevMap, [key]: next };
      if (shallowEqualViewStateMap(prevMap, nextMap)) return current;
      return {
        ...current,
        workspace: {
          ...current.workspace,
          viewStatesByResourceId: {
            ...current.workspace.viewStatesByResourceId,
            [activeResource.id]: nextMap,
          },
        },
      };
    });
  }

  function setGraphViewState(next: GraphViewState) {
    patchViewState("graph", next);
  }

  async function submitAgentMessage(seed?: string) {
    if (!projectData || !activeResource) return;
    const content = (seed ?? agentDraft).trim();
    if (!content) return;

    const graphState = projectData.workspace.viewStatesByResourceId[activeResource.id]?.graph;
    const characterState = projectData.workspace.viewStatesByResourceId[activeResource.id]?.characters;
    const timelineState = projectData.workspace.viewStatesByResourceId[activeResource.id]?.timeline;
    const mapState = projectData.workspace.viewStatesByResourceId[activeResource.id]?.map;

    const selectedIds = [
      graphState?.selectedEntityId,
      characterState?.selectedCharacterId,
      timelineState?.selectedEventId,
      mapState?.activeZoneId,
    ].filter(Boolean) as string[];

    const userMessage: AgentMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
      createdAt: new Date().toISOString(),
      contextSnapshot: buildContextSnapshot(projectData.project.id, activeResource, activeView, selectedIds),
    };

    updateProject((current) => ({
      ...current,
      helper: {
        thread: {
          ...current.helper.thread,
          messages: [...current.helper.thread.messages, userMessage],
        },
      },
    }));

    setAgentDraft("");
    setAgentSending(true);
    try {
      const payload = await sendHelperAgentMessage(workId, {
        message: content,
        context: buildContextSnapshot(projectData.project.id, activeResource, activeView, selectedIds),
      });
      updateProject((current) => ({
        ...current,
        helper: {
          thread: {
            ...current.helper.thread,
            messages: [...current.helper.thread.messages, payload.message],
          },
        },
      }));
    } finally {
      setAgentSending(false);
    }
  }

  if (loading) {
    return <Group justify="center" py="xl"><Loader /></Group>;
  }

  if (error || !projectData || !activeResource) {
    return <EmptyState title="Studio 加载失败" description={error ?? "无法获取当前作品的 Studio 数据。"} actionLabel="稍后重试" />;
  }

  const graphState = projectData.workspace.viewStatesByResourceId[activeResource.id]?.graph ?? { selectedEntityId: undefined, selectedEdgeId: undefined, connectMode: false };
  const timelineState = projectData.workspace.viewStatesByResourceId[activeResource.id]?.timeline ?? { laneMode: "time", rangeStart: "", rangeEnd: "" };
  const mapState = projectData.workspace.viewStatesByResourceId[activeResource.id]?.map ?? { zoom: 1, activeLayer: "regions" };
  const characterState = projectData.workspace.viewStatesByResourceId[activeResource.id]?.characters ?? { sortBy: "importance" };
  const outlineState = projectData.workspace.viewStatesByResourceId[activeResource.id]?.outline ?? { activeSection: "goal" };
  const currentContext = buildContextSnapshot(
    projectData.project.id,
    activeResource,
    activeView,
    [graphState.selectedEntityId, characterState.selectedCharacterId, timelineState.selectedEventId, mapState.activeZoneId].filter(Boolean) as string[],
  );

  return (
    <div style={cssVars}>
      <Group align="stretch" gap={0} style={{ minHeight: `calc(100vh - ${style.layout.topbarHeight}px)` }}>
        <div style={{ width: 220, borderRight: "1px solid var(--mantine-color-gray-3)", display: "flex", flexDirection: "column" }}>
          <ScrollArea type="auto" style={{ flex: 1 }}>
            <Stack gap="md" p="xs">
              <SidebarSection title="故事大纲" icon={<IconBinaryTree2 size={14} />} items={grouped.story} activeId={activeResource.id} onSelect={setActiveResource} />
              <SidebarSection title="章节大纲" icon={<IconBooks size={14} />} items={grouped.chapters} activeId={activeResource.id} onSelect={setActiveResource} />
            </Stack>
          </ScrollArea>
        </div>

        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <Group justify="space-between" px="sm" py={6} style={{ borderBottom: "1px solid var(--mantine-color-gray-3)" }}>
            <Group gap={6}>
              <Text size="sm" fw={700}>{activeResource.title}</Text>
              <Badge size="xs" variant="light">{activeResource.kind === "story-outline" ? "story" : "chapter"}</Badge>
            </Group>
            <Group gap={6}>
              <Tabs value={activeView} onChange={(value) => value && setActiveView(value as StudioViewType)}>
                <Tabs.List>
                  {activeResource.supportedViews.map((view) => (
                    <Tabs.Tab key={view} value={view} leftSection={viewIcon(view)}>{VIEW_LABELS[view]}</Tabs.Tab>
                  ))}
                </Tabs.List>
              </Tabs>
              <Tooltip label={projectData.workspace.helperOpen ? "收起助手" : "打开助手"}>
                <ActionIcon
                  variant="subtle"
                  onClick={() => updateProject((current) => ({
                    ...current,
                    workspace: { ...current.workspace, helperOpen: !current.workspace.helperOpen },
                  }))}
                >
                  {projectData.workspace.helperOpen ? <IconChevronRight size={16} /> : <IconMessage2 size={16} />}
                </ActionIcon>
              </Tooltip>
            </Group>
          </Group>

          <div style={{ flex: 1, minHeight: 0 }}>
            {activeView === "graph" ? (
              <StoryGraphEditor
                entities={projectData.storyData.entities}
                relations={projectData.storyData.relations}
                viewState={graphState}
                onViewStateChange={setGraphViewState}
                onGraphChange={(next) => updateProject((current) => ({
                  ...current,
                  storyData: {
                    ...current.storyData,
                    entities: next.entities,
                    relations: next.relations,
                  },
                }))}
              />
            ) : activeView === "timeline" ? (
              <TimelineView events={projectData.storyData.timelineEvents} state={timelineState} onChange={(next) => patchViewState("timeline", next)} />
            ) : activeView === "map" ? (
              <MapView regions={projectData.storyData.mapRegions} state={mapState} onChange={(next) => patchViewState("map", next)} />
            ) : activeView === "characters" ? (
              <CharacterView characters={projectData.storyData.characters} state={characterState} onChange={(next) => patchViewState("characters", next)} />
            ) : (
              <div style={{ padding: 12, height: "100%" }}>
                <ChapterOutlineView outline={projectData.storyData.chapterOutlines.find((item) => item.id === activeResource.id)} state={outlineState} onChange={(next) => patchViewState("outline", next)} />
              </div>
            )}
          </div>
        </div>

        <div
          style={{
            width: projectData.workspace.helperOpen ? projectData.workspace.helperWidth : 36,
            borderLeft: "1px solid var(--mantine-color-gray-3)",
            display: "flex",
            flexDirection: "column",
            transition: "width 140ms ease",
            overflow: "hidden",
          }}
        >
          {projectData.workspace.helperOpen ? (
            <>
              <Group justify="space-between" px="xs" py={6} style={{ borderBottom: "1px solid var(--mantine-color-gray-3)" }}>
                <Group gap={6}>
                  <ActionIcon variant="subtle" size="sm"><IconSparkles size={14} /></ActionIcon>
                  <Text size="sm">{activeResource.title}</Text>
                </Group>
                <ActionIcon variant="subtle" size="sm" onClick={() => updateProject((current) => ({ ...current, workspace: { ...current.workspace, helperOpen: false } }))}>
                  <IconChevronRight size={14} />
                </ActionIcon>
              </Group>
              <Group gap={6} p="xs">
                <ActionIcon variant="light" size="sm" onClick={() => submitAgentMessage("总结当前结构薄弱点")}><IconSparkles size={14} /></ActionIcon>
                <ActionIcon variant="light" size="sm" onClick={() => submitAgentMessage("给我下一步推进建议")}><IconRefresh size={14} /></ActionIcon>
                <Text size="xs" c="dimmed" truncate>{VIEW_LABELS[activeView]} · {currentContext.selectedEntityIds?.join("、") || "无选中"}</Text>
              </Group>
              <Divider />
              <ScrollArea type="auto" style={{ flex: 1 }}>
                <Stack gap={8} p="xs">
                  {projectData.helper.thread.messages.map((message) => (
                    <div
                      key={message.id}
                      style={{
                        alignSelf: message.role === "user" ? "flex-end" : "stretch",
                        maxWidth: "92%",
                        padding: "8px 10px",
                        borderRadius: 8,
                        background: message.role === "user" ? "rgba(92,124,250,0.08)" : "var(--mantine-color-gray-0)",
                        border: "1px solid var(--mantine-color-gray-3)",
                      }}
                    >
                      <Text size="xs" c="dimmed">{message.role === "user" ? "你" : "AI"}</Text>
                      <Text size="sm">{message.content}</Text>
                    </div>
                  ))}
                </Stack>
              </ScrollArea>
              <div style={{ padding: 8, borderTop: "1px solid var(--mantine-color-gray-3)" }}>
                <Textarea minRows={3} autosize value={agentDraft} onChange={(e) => setAgentDraft(e.currentTarget.value)} placeholder="输入问题" />
                <Group justify="space-between" mt={8}>
                  <Text size="xs" c="dimmed">仅本页内状态</Text>
                  <ActionIcon variant="filled" onClick={() => submitAgentMessage()} disabled={agentSending}>
                    <IconChevronRight size={14} />
                  </ActionIcon>
                </Group>
              </div>
            </>
          ) : (
            <Tooltip label="打开助手" position="left">
              <ActionIcon variant="subtle" m={4} onClick={() => updateProject((current) => ({ ...current, workspace: { ...current.workspace, helperOpen: true } }))}>
                <IconMessage2 size={16} />
              </ActionIcon>
            </Tooltip>
          )}
        </div>
      </Group>
    </div>
  );
}

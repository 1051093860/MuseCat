"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Connection,
  Controls,
  Edge,
  Handle,
  MiniMap,
  Node,
  NodeProps,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import {
  ActionIcon,
  Badge,
  Button,
  Divider,
  Group,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Text,
  TextInput,
  Textarea,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowsMove,
  IconBolt,
  IconLayoutGrid,
  IconPlus,
  IconTrash,
  IconVectorBezier,
  IconZoomReset,
} from "@tabler/icons-react";
import type {
  GraphViewState,
  StoryEntitySummary,
  StoryEntityType,
  StoryRelationSummary,
  StoryRelationType,
} from "@/features/studio/types";

type GraphNodeData = {
  label: string;
  type: StoryEntityType;
  description: string;
};

type GraphNode = Node<GraphNodeData>;
type GraphEdge = Edge<{ type: StoryRelationType }>;

const NODE_TYPE_OPTIONS: Array<{ value: StoryEntityType; label: string }> = [
  { value: "character", label: "角色" },
  { value: "location", label: "地点" },
  { value: "event", label: "事件" },
  { value: "item", label: "物品" },
  { value: "organization", label: "组织" },
  { value: "concept", label: "概念" },
];

const EDGE_TYPE_OPTIONS: Array<{ value: StoryRelationType; label: string }> = [
  { value: "related_to", label: "相关" },
  { value: "happens_at", label: "发生于" },
  { value: "participates_in", label: "参与" },
  { value: "owns", label: "拥有" },
  { value: "conflicts_with", label: "冲突" },
  { value: "knows", label: "知晓" },
  { value: "causes", label: "因果" },
];

const TYPE_TONE: Record<StoryEntityType, { bg: string; border: string; text: string }> = {
  character: { bg: "#f3f0ff", border: "#c0a7ff", text: "#5f3dc4" },
  location: { bg: "#e7f5ff", border: "#91d5ff", text: "#1864ab" },
  event: { bg: "#fff4e6", border: "#ffc078", text: "#d9480f" },
  item: { bg: "#ebfbee", border: "#8ce99a", text: "#2b8a3e" },
  organization: { bg: "#fff0f6", border: "#faa2c1", text: "#c2255c" },
  concept: { bg: "#f8f9fa", border: "#ced4da", text: "#495057" },
};

function StoryNode({ data, selected }: NodeProps<GraphNode>) {
  const tone = TYPE_TONE[data.type];
  return (
    <div
      style={{
        minWidth: 180,
        maxWidth: 240,
        borderRadius: 16,
        border: `1px solid ${selected ? "#5c7cfa" : tone.border}`,
        background: selected ? "#edf2ff" : tone.bg,
        boxShadow: selected ? "0 0 0 2px rgba(92,124,250,0.18)" : "0 8px 24px rgba(0,0,0,0.06)",
        padding: 12,
      }}
    >
      <Handle type="target" position={Position.Top} style={{ width: 10, height: 10 }} />
      <Stack gap={6}>
        <Group justify="space-between" align="flex-start" gap="xs">
          <Text fw={700} size="sm">{data.label}</Text>
          <Badge radius="xl" variant="light" style={{ color: tone.text }}>{data.type}</Badge>
        </Group>
        <Text size="xs" c="dimmed" lineClamp={3}>{data.description || "暂无描述"}</Text>
      </Stack>
      <Handle type="source" position={Position.Bottom} style={{ width: 10, height: 10 }} />
    </div>
  );
}

const nodeTypes = { storyNode: StoryNode };

function makeNodes(entities: StoryEntitySummary[]): GraphNode[] {
  return entities.map((entity) => ({
    id: entity.id,
    type: "storyNode",
    position: { x: entity.x, y: entity.y },
    data: {
      label: entity.name,
      type: entity.type,
      description: entity.description,
    },
  }));
}

function makeEdges(relations: StoryRelationSummary[]): GraphEdge[] {
  return relations.map((relation) => ({
    id: relation.id,
    source: relation.sourceId,
    target: relation.targetId,
    label: relation.label,
    type: "smoothstep",
    markerEnd: { type: "arrowclosed" },
    data: { type: relation.type },
  }));
}

function toEntities(nodes: GraphNode[]): StoryEntitySummary[] {
  return nodes.map((node) => ({
    id: node.id,
    name: node.data.label,
    type: node.data.type,
    description: node.data.description,
    x: Math.round(node.position.x),
    y: Math.round(node.position.y),
  }));
}

function toRelations(edges: GraphEdge[]): StoryRelationSummary[] {
  return edges.map((edge) => ({
    id: edge.id,
    sourceId: edge.source,
    targetId: edge.target,
    label: typeof edge.label === "string" ? edge.label : "关联",
    type: edge.data?.type ?? "related_to",
  }));
}

function GraphCanvasActions({
  connectMode,
  onToggleConnectMode,
  onAddNode,
  onDeleteSelection,
  onAutoLayout,
}: {
  connectMode: boolean;
  onToggleConnectMode: () => void;
  onAddNode: () => void;
  onDeleteSelection: () => void;
  onAutoLayout: () => void;
}) {
  const { fitView, zoomIn, zoomOut } = useReactFlow();

  return (
    <Group gap="xs">
      <Tooltip label="新增节点">
        <ActionIcon variant="light" radius="xl" size="lg" onClick={onAddNode}>
          <IconPlus size={18} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label={connectMode ? "退出连线模式" : "进入连线模式"}>
        <ActionIcon
          variant={connectMode ? "filled" : "light"}
          radius="xl"
          size="lg"
          onClick={onToggleConnectMode}
        >
          <IconVectorBezier size={18} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="删除选中对象">
        <ActionIcon variant="light" radius="xl" size="lg" onClick={onDeleteSelection}>
          <IconTrash size={18} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="自动整理">
        <ActionIcon variant="light" radius="xl" size="lg" onClick={onAutoLayout}>
          <IconLayoutGrid size={18} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="适配视图">
        <ActionIcon variant="light" radius="xl" size="lg" onClick={() => fitView({ padding: 0.18, duration: 250 })}>
          <IconZoomReset size={18} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="缩小">
        <ActionIcon variant="light" radius="xl" size="lg" onClick={() => zoomOut({ duration: 150 })}>
          <IconArrowsMove size={18} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="放大">
        <ActionIcon variant="light" radius="xl" size="lg" onClick={() => zoomIn({ duration: 150 })}>
          <IconBolt size={18} />
        </ActionIcon>
      </Tooltip>
    </Group>
  );
}

function StoryGraphEditorInner({
  entities,
  relations,
  viewState,
  onViewStateChange,
  onGraphChange,
}: StoryGraphEditorProps) {
  const [nodes, setNodes] = useState<GraphNode[]>(() => makeNodes(entities));
  const [edges, setEdges] = useState<GraphEdge[]>(() => makeEdges(relations));
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);

  useEffect(() => {
    const nextNodes = makeNodes(entities);
    setNodes(nextNodes);
    nodesRef.current = nextNodes;
  }, [entities]);

  useEffect(() => {
    const nextEdges = makeEdges(relations);
    setEdges(nextEdges);
    edgesRef.current = nextEdges;
  }, [relations]);

  const selectedNode = nodes.find((node) => node.id === viewState.selectedEntityId);
  const selectedEdge = edges.find((edge) => edge.id === viewState.selectedEdgeId);

  const syncGraph = useCallback((nextNodes: GraphNode[], nextEdges: GraphEdge[]) => {
    onGraphChange({ entities: toEntities(nextNodes), relations: toRelations(nextEdges) });
  }, [onGraphChange]);

  const updateNodes = useCallback((updater: (current: GraphNode[]) => GraphNode[]) => {
    setNodes((current) => {
      const next = updater(current);
      nodesRef.current = next;
      syncGraph(next, edgesRef.current);
      return next;
    });
  }, [syncGraph]);

  const updateEdges = useCallback((updater: (current: GraphEdge[]) => GraphEdge[]) => {
    setEdges((current) => {
      const next = updater(current);
      edgesRef.current = next;
      syncGraph(nodesRef.current, next);
      return next;
    });
  }, [syncGraph]);

  const onNodesChange = useCallback((changes: Parameters<typeof applyNodeChanges<GraphNode>>[0]) => {
    updateNodes((current) => applyNodeChanges(changes, current));
  }, [updateNodes]);

  const onEdgesChange = useCallback((changes: Parameters<typeof applyEdgeChanges<GraphEdge>>[0]) => {
    updateEdges((current) => applyEdgeChanges(changes, current));
  }, [updateEdges]);

  const onConnect = useCallback((connection: Connection) => {
    updateEdges((current) => addEdge({
      ...connection,
      id: `rel-${Date.now()}`,
      label: "关联",
      type: "smoothstep",
      markerEnd: { type: "arrowclosed" },
      data: { type: "related_to" },
    }, current));
    onViewStateChange({ ...viewState, connectMode: false, selectedEdgeId: undefined });
  }, [onViewStateChange, updateEdges, viewState]);

  const handleSelectionChange = useCallback(({ nodes: selectedNodes, edges: selectedEdges }: { nodes: GraphNode[]; edges: GraphEdge[] }) => {
    const nextSelectedEntityId = selectedNodes[0]?.id;
    const nextSelectedEdgeId = selectedEdges[0]?.id;
    if (
      nextSelectedEntityId === viewState.selectedEntityId &&
      nextSelectedEdgeId === viewState.selectedEdgeId
    ) {
      return;
    }
    onViewStateChange({
      ...viewState,
      selectedEntityId: nextSelectedEntityId,
      selectedEdgeId: nextSelectedEdgeId,
    });
  }, [onViewStateChange, viewState]);

  const addNode = useCallback(() => {
    const nextIndex = nodesRef.current.length + 1;
    const newNode: GraphNode = {
      id: `node-${Date.now()}`,
      type: "storyNode",
      position: { x: 120 + (nextIndex % 4) * 220, y: 100 + Math.floor(nextIndex / 4) * 180 },
      data: {
        label: `新节点 ${nextIndex}`,
        type: "concept",
        description: "请在右侧补充这个节点的语义描述。",
      },
    };
    updateNodes((current) => [...current, newNode]);
    onViewStateChange({ ...viewState, selectedEntityId: newNode.id, selectedEdgeId: undefined });
  }, [onViewStateChange, updateNodes, viewState]);

  const deleteSelection = useCallback(() => {
    if (viewState.selectedEntityId) {
      updateNodes((current) => current.filter((node) => node.id !== viewState.selectedEntityId));
      updateEdges((current) => current.filter((edge) => edge.source !== viewState.selectedEntityId && edge.target !== viewState.selectedEntityId));
      onViewStateChange({ ...viewState, selectedEntityId: undefined, selectedEdgeId: undefined });
      return;
    }
    if (viewState.selectedEdgeId) {
      updateEdges((current) => current.filter((edge) => edge.id !== viewState.selectedEdgeId));
      onViewStateChange({ ...viewState, selectedEdgeId: undefined });
    }
  }, [onViewStateChange, updateEdges, updateNodes, viewState]);

  const autoLayout = useCallback(() => {
    updateNodes((current) => current.map((node, index) => ({
      ...node,
      position: {
        x: 80 + (index % 3) * 280,
        y: 80 + Math.floor(index / 3) * 190,
      },
    })));
  }, [updateNodes]);

  const updateSelectedNode = useCallback((patch: Partial<GraphNodeData>) => {
    if (!viewState.selectedEntityId) return;
    updateNodes((current) => current.map((node) => node.id === viewState.selectedEntityId ? { ...node, data: { ...node.data, ...patch } } : node));
  }, [updateNodes, viewState.selectedEntityId]);

  const updateSelectedEdge = useCallback((patch: Partial<GraphEdge>) => {
    if (!viewState.selectedEdgeId) return;
    updateEdges((current) => current.map((edge) => edge.id === viewState.selectedEdgeId ? { ...edge, ...patch } : edge));
  }, [updateEdges, viewState.selectedEdgeId]);

  const relationSourceLabel = useMemo(() => {
    if (!selectedEdge) return "";
    return nodes.find((node) => node.id === selectedEdge.source)?.data.label ?? selectedEdge.source;
  }, [nodes, selectedEdge]);

  const relationTargetLabel = useMemo(() => {
    if (!selectedEdge) return "";
    return nodes.find((node) => node.id === selectedEdge.target)?.data.label ?? selectedEdge.target;
  }, [nodes, selectedEdge]);

  return (
    <Group align="stretch" gap="md" style={{ height: "100%" }}>
      <div style={{ flex: 1, minWidth: 0, minHeight: 640, display: "flex", flexDirection: "column" }}>
        <Group justify="space-between" px="xs" py={6} style={{ borderBottom: "1px solid var(--mantine-color-gray-3)" }}>
          <Text size="sm" fw={700}>Graph</Text>
          <GraphCanvasActions
            connectMode={Boolean(viewState.connectMode)}
            onToggleConnectMode={() => onViewStateChange({ ...viewState, connectMode: !viewState.connectMode })}
            onAddNode={addNode}
            onDeleteSelection={deleteSelection}
            onAutoLayout={autoLayout}
          />
        </Group>
        <div style={{ flex: 1, minHeight: 0 }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={viewState.connectMode ? onConnect : undefined}
            onSelectionChange={handleSelectionChange}
            minZoom={0.3}
            maxZoom={1.8}
            panOnScroll
            selectionOnDrag
            nodesDraggable
            nodesConnectable={Boolean(viewState.connectMode)}
            edgesReconnectable={false}
            elementsSelectable
            defaultEdgeOptions={{ type: "smoothstep", markerEnd: { type: "arrowclosed" } }}
          >
            <Background />
            <Controls showInteractive={false} />
            <MiniMap zoomable pannable nodeBorderRadius={12} style={{ background: "#fff" }} />
          </ReactFlow>
        </div>
      </div>

      <div style={{ width: 300, display: "flex", flexDirection: "column", borderLeft: "1px solid var(--mantine-color-gray-3)", padding: 12 }}>
        <Stack gap="sm" style={{ flex: 1, minHeight: 0 }}>
          <Group justify="space-between">
            <Text size="sm" fw={700}>Inspector</Text>
            <Badge variant="light" radius="xl">{selectedNode ? "节点" : selectedEdge ? "关系" : "概览"}</Badge>
          </Group>

          {selectedNode ? (
            <ScrollArea type="auto" style={{ flex: 1 }}>
              <Stack gap="sm">
                <TextInput
                  label="节点标题"
                  value={selectedNode.data.label}
                  onChange={(event) => updateSelectedNode({ label: event.currentTarget.value })}
                />
                <Select
                  label="节点类型"
                  data={NODE_TYPE_OPTIONS}
                  value={selectedNode.data.type}
                  onChange={(value) => value && updateSelectedNode({ type: value as StoryEntityType })}
                />
                <Textarea
                  label="节点描述"
                  minRows={4}
                  autosize
                  value={selectedNode.data.description}
                  onChange={(event) => updateSelectedNode({ description: event.currentTarget.value })}
                />
                <Group grow>
                  <Paper withBorder radius="lg" p="sm">
                    <Text size="xs" c="dimmed">X</Text>
                    <Text fw={600}>{Math.round(selectedNode.position.x)}</Text>
                  </Paper>
                  <Paper withBorder radius="lg" p="sm">
                    <Text size="xs" c="dimmed">Y</Text>
                    <Text fw={600}>{Math.round(selectedNode.position.y)}</Text>
                  </Paper>
                </Group>
              </Stack>
            </ScrollArea>
          ) : selectedEdge ? (
            <Stack gap="sm">
              <TextInput
                label="关系标签"
                value={typeof selectedEdge.label === "string" ? selectedEdge.label : ""}
                onChange={(event) => updateSelectedEdge({ label: event.currentTarget.value })}
              />
              <Select
                label="关系类型"
                data={EDGE_TYPE_OPTIONS}
                value={selectedEdge.data?.type ?? "related_to"}
                onChange={(value) => value && updateSelectedEdge({ data: { type: value as StoryRelationType } })}
              />
              <Paper withBorder radius="lg" p="sm">
                <Text size="xs" c="dimmed">起点</Text>
                <Text fw={600}>{relationSourceLabel}</Text>
              </Paper>
              <Paper withBorder radius="lg" p="sm">
                <Text size="xs" c="dimmed">终点</Text>
                <Text fw={600}>{relationTargetLabel}</Text>
              </Paper>
            </Stack>
          ) : (
            <Stack gap="sm">
              <Paper withBorder radius="lg" p="sm">
                <Text size="xs" c="dimmed">节点数</Text>
                <Text fw={700}>{nodes.length}</Text>
              </Paper>
              <Paper withBorder radius="lg" p="sm">
                <Text size="xs" c="dimmed">关系数</Text>
                <Text fw={700}>{edges.length}</Text>
              </Paper>
              <Paper withBorder radius="lg" p="sm">
                <Text size="sm" c="dimmed">建议先补齐每个核心角色关联的“关键事件”和“关键地点”，这样图谱会更接近叙事驱动结构。</Text>
              </Paper>
            </Stack>
          )}
        </Stack>
      </div>
    </Group>
  );
}

export interface StoryGraphEditorProps {
  entities: StoryEntitySummary[];
  relations: StoryRelationSummary[];
  viewState: GraphViewState;
  onViewStateChange: (next: GraphViewState) => void;
  onGraphChange: (next: {
    entities: StoryEntitySummary[];
    relations: StoryRelationSummary[];
  }) => void;
}

export function StoryGraphEditor(props: StoryGraphEditorProps) {
  return (
    <ReactFlowProvider>
      <StoryGraphEditorInner {...props} />
    </ReactFlowProvider>
  );
}

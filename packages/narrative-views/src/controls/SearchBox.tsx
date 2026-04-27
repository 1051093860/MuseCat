"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GraphNode, GraphSearchResult, Id } from "../core/types";

export type SearchBoxProps = {
  placeholder?: string;
  results?: GraphSearchResult[];
  nodes?: GraphNode[];
  onSearch: (query: string) => void;
  onSelectNode?: (nodeId: Id) => void;
};

export function SearchBox({
  placeholder = "搜索节点、拼音、首字母、标签...",
  results = [],
  nodes = [],
  onSearch,
  onSelectNode
}: SearchBoxProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nodeById = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const visibleResults = results.slice(0, 8);
  const hasQuery = query.trim().length > 0;

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const submitResult = (nodeId?: Id) => {
    if (!nodeId) return;
    onSelectNode?.(nodeId);
    setOpen(false);
  };

  return (
    <form
      className="nv-search"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(query);
        setOpen(true);
      }}
    >
      <div className="nv-search-box">
        <input
          ref={inputRef}
          className="nv-input nv-search-input"
          value={query}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            setActiveIndex(0);
            setOpen(true);
            onSearch(next);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((i) => Math.min(i + 1, Math.max(0, visibleResults.length - 1)));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((i) => Math.max(0, i - 1));
            } else if (e.key === "Enter" && open && visibleResults[activeIndex]) {
              e.preventDefault();
              submitResult(visibleResults[activeIndex].nodeId);
            }
          }}
          placeholder={placeholder}
        />
        {hasQuery ? (
          <button
            className="nv-search-clear"
            type="button"
            title="清空搜索"
            onClick={() => {
              setQuery("");
              setOpen(false);
              onSearch("");
              inputRef.current?.focus();
            }}
          >
            ×
          </button>
        ) : <span className="nv-search-hotkey">Ctrl K</span>}

        {open && hasQuery ? (
          <div className="nv-search-popover" onMouseDown={(e) => e.preventDefault()}>
            <div className="nv-search-popover-head">
              <span>本地节点搜索</span>
              <small>支持中文 / pinyin / 首字母 / 多关键词</small>
            </div>
            {visibleResults.length ? (
              <div className="nv-search-results">
                {visibleResults.map((result, index) => {
                  const node = nodeById.get(result.nodeId);
                  if (!node) return null;
                  return (
                    <button
                      type="button"
                      key={result.id}
                      className={`nv-search-result ${index === activeIndex ? "active" : ""}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => submitResult(result.nodeId)}
                    >
                      <span className={`nv-search-kind kind-${node.kind}`}>{kindName(node.kind)}</span>
                      <span className="nv-search-main">
                        <strong>{node.title}</strong>
                        <small>{result.reason}</small>
                      </span>
                      <span className="nv-search-score">{Math.round(result.score * 100)}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="nv-search-empty">
                未命中节点。可以试试：名称片段、标签、拼音全拼、拼音首字母，例如 <code>ldc</code>、<code>lin dong</code>、<code>主线</code>。
              </div>
            )}
          </div>
        ) : null}
      </div>
      <button className="nv-button" type="submit">搜索</button>
    </form>
  );
}

function kindName(kind: GraphNode["kind"]): string {
  const names: Record<GraphNode["kind"], string> = {
    project: "项目",
    character: "人物",
    event: "事件",
    location: "地点",
    organization: "组织",
    item: "物品",
    proposition: "命题",
    chapter: "章节",
    route: "路线"
  };
  return names[kind] ?? kind;
}

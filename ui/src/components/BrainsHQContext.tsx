/**
 * BrainsHQ Knowledge Context — shows related knowledge when viewing a task.
 * Queries BrainsHQ /query endpoint with the task title and displays results.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Brain, ChevronDown, ChevronRight, ExternalLink } from "lucide-react";
import { bebossApi } from "../api/beboss";

interface BrainsHQContextProps {
  taskTitle: string;
  taskId: string;
}

export function BrainsHQContext({ taskTitle, taskId }: BrainsHQContextProps) {
  const [expanded, setExpanded] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["beboss", "task-context", taskId],
    queryFn: () => bebossApi.query(taskTitle),
    enabled: expanded && taskTitle.length > 0,
    staleTime: 60_000,
  });

  const results = data?.results ?? [];

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <button
        type="button"
        className="w-full flex items-center gap-2 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:bg-accent/30 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <Brain className="h-3.5 w-3.5 text-primary shrink-0" />
        <span>BrainsHQ Context</span>
        <span className="ml-auto">
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-border px-4 py-3">
          {isLoading ? (
            <p className="text-xs text-muted-foreground animate-pulse">Querying BrainsHQ...</p>
          ) : results.length === 0 ? (
            <p className="text-xs text-muted-foreground">No related knowledge found.</p>
          ) : (
            <div className="space-y-3">
              {results.slice(0, 5).map((result, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-muted-foreground/50">
                      {(result.score * 100).toFixed(0)}%
                    </span>
                    <span className="text-[10px] text-muted-foreground/70 truncate">
                      {result.source}
                    </span>
                  </div>
                  <p className="text-xs text-foreground/80 line-clamp-3">{result.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

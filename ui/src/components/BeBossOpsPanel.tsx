/**
 * BeBoss Operations Centre — Dashboard integration panels.
 * Shows BrainsHQ health, resource status, agent fleet, event bus depth,
 * and the latest /think output preview.
 */
import { useQuery } from "@tanstack/react-query";
import {
  Brain,
  Server,
  Users,
  Zap,
  Activity,
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { bebossApi } from "../api/beboss";
import type { BrainsHQHealth, ResourceStatus, AgentFleetStatus, ThinkOutput } from "../api/beboss";

// ── Query keys ─────────────────────────────────────────────────────────

const BEBOSS_KEYS = {
  health: ["beboss", "health"] as const,
  resources: ["beboss", "resources"] as const,
  fleet: ["beboss", "fleet"] as const,
  queue: ["beboss", "queue"] as const,
  think: ["beboss", "think"] as const,
  events: ["beboss", "events"] as const,
};

// ── Status indicator helpers ───────────────────────────────────────────

function StatusDot({ status }: { status: "healthy" | "warning" | "degraded" | "dead" | "down" | string }) {
  const colorMap: Record<string, string> = {
    healthy: "bg-[var(--beboss-success,#30D158)]",
    warning: "bg-[var(--beboss-warning,#FF9F0A)]",
    degraded: "bg-[var(--beboss-warning,#FF9F0A)]",
    dead: "bg-[var(--beboss-error,#FF3B30)]",
    down: "bg-[var(--beboss-error,#FF3B30)]",
  };
  return (
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full shrink-0 ${colorMap[status] ?? "bg-muted-foreground/40"}`}
    />
  );
}

function StatusLabel({ status }: { status: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <StatusDot status={status} />
      <span className="text-xs capitalize text-muted-foreground">{status}</span>
    </span>
  );
}

// ── Card wrapper ───────────────────────────────────────────────────────

function OpsCard({
  title,
  icon: Icon,
  children,
  className = "",
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-lg border border-border bg-card p-4 shadow-sm ${className}`}>
      <div className="flex items-center gap-2 mb-3">
        <Icon className="h-4 w-4 text-primary shrink-0" />
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </h4>
      </div>
      {children}
    </div>
  );
}

// ── 1. BrainsHQ Health Card ────────────────────────────────────────────

export function BrainsHQHealthCard() {
  const { data, isLoading } = useQuery({
    queryKey: BEBOSS_KEYS.health,
    queryFn: () => bebossApi.health(),
    refetchInterval: 15_000,
  });

  const health: BrainsHQHealth = data ?? { status: "down" };

  return (
    <OpsCard title="BrainsHQ" icon={Brain}>
      {isLoading ? (
        <div className="h-12 flex items-center">
          <span className="text-xs text-muted-foreground animate-pulse">Connecting...</span>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <StatusLabel status={health.status} />
            {health.version && (
              <span className="text-[10px] font-mono text-muted-foreground/60">v{health.version}</span>
            )}
          </div>
          {health.entities_count != null && (
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Entities</span>
              <span className="font-medium tabular-nums">{health.entities_count.toLocaleString()}</span>
            </div>
          )}
          {health.queue_depth != null && (
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Queue depth</span>
              <span className="font-medium tabular-nums">{health.queue_depth}</span>
            </div>
          )}
          {health.uptime_seconds != null && (
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Uptime</span>
              <span className="font-medium tabular-nums">{formatUptime(health.uptime_seconds)}</span>
            </div>
          )}
        </div>
      )}
    </OpsCard>
  );
}

// ── 2. Resource Status Card ────────────────────────────────────────────

export function ResourceStatusCard() {
  const { data, isLoading } = useQuery({
    queryKey: BEBOSS_KEYS.resources,
    queryFn: () => bebossApi.resources(),
    refetchInterval: 30_000,
  });

  const res: ResourceStatus = data ?? {};

  return (
    <OpsCard title="Resources" icon={Server}>
      {isLoading ? (
        <div className="h-12 flex items-center">
          <span className="text-xs text-muted-foreground animate-pulse">Loading...</span>
        </div>
      ) : (
        <div className="space-y-2">
          {res.memory_total_gb != null && (
            <ResourceBar
              label="Memory"
              used={res.memory_used_gb ?? 0}
              total={res.memory_total_gb}
              unit="GB"
            />
          )}
          {res.swap_total_gb != null && res.swap_total_gb > 0 && (
            <ResourceBar
              label="Swap"
              used={res.swap_used_gb ?? 0}
              total={res.swap_total_gb}
              unit="GB"
            />
          )}
          {res.disk_total_gb != null && (
            <ResourceBar
              label="Disk"
              used={res.disk_used_gb ?? 0}
              total={res.disk_total_gb}
              unit="GB"
            />
          )}
          {res.containers_total != null && (
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Containers</span>
              <span className="font-medium tabular-nums">
                {res.containers_running ?? 0}/{res.containers_total} running
              </span>
            </div>
          )}
        </div>
      )}
    </OpsCard>
  );
}

function ResourceBar({
  label,
  used,
  total,
  unit,
}: {
  label: string;
  used: number;
  total: number;
  unit: string;
}) {
  const pct = total > 0 ? Math.min((used / total) * 100, 100) : 0;
  const barColor =
    pct > 90
      ? "bg-[var(--beboss-error,#FF3B30)]"
      : pct > 70
        ? "bg-[var(--beboss-warning,#FF9F0A)]"
        : "bg-[var(--beboss-blue,#0071E3)]";

  return (
    <div>
      <div className="flex justify-between text-xs mb-0.5">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">
          {used.toFixed(1)}/{total.toFixed(1)} {unit}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted/60 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ── 3. Agent Fleet Status Card ─────────────────────────────────────────

export function AgentFleetCard() {
  const { data, isLoading } = useQuery({
    queryKey: BEBOSS_KEYS.fleet,
    queryFn: () => bebossApi.fleet(),
    refetchInterval: 15_000,
  });

  const fleet: AgentFleetStatus = data ?? { healthy: 0, warning: 0, dead: 0, total: 0, agents: [] };

  return (
    <OpsCard title="Agent Fleet" icon={Users}>
      {isLoading ? (
        <div className="h-12 flex items-center">
          <span className="text-xs text-muted-foreground animate-pulse">Loading...</span>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="flex items-center justify-center gap-1">
                <CheckCircle className="h-3.5 w-3.5 text-[var(--beboss-success,#30D158)]" />
                <span className="text-lg font-semibold tabular-nums">{fleet.healthy}</span>
              </div>
              <span className="text-[10px] text-muted-foreground">Healthy</span>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--beboss-warning,#FF9F0A)]" />
                <span className="text-lg font-semibold tabular-nums">{fleet.warning}</span>
              </div>
              <span className="text-[10px] text-muted-foreground">Warning</span>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1">
                <XCircle className="h-3.5 w-3.5 text-[var(--beboss-error,#FF3B30)]" />
                <span className="text-lg font-semibold tabular-nums">{fleet.dead}</span>
              </div>
              <span className="text-[10px] text-muted-foreground">Dead</span>
            </div>
          </div>
          <div className="text-[10px] text-center text-muted-foreground/60">
            {fleet.total} total agents
          </div>
        </div>
      )}
    </OpsCard>
  );
}

// ── 4. Event Bus Depth Card ────────────────────────────────────────────

export function EventBusCard() {
  const { data, isLoading } = useQuery({
    queryKey: BEBOSS_KEYS.queue,
    queryFn: () => bebossApi.queueStatus(),
    refetchInterval: 10_000,
  });

  return (
    <OpsCard title="Event Bus" icon={Zap}>
      {isLoading ? (
        <div className="h-12 flex items-center">
          <span className="text-xs text-muted-foreground animate-pulse">Loading...</span>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <div className="text-center">
            <div className="text-2xl font-semibold tabular-nums">{data?.depth ?? 0}</div>
            <div className="text-[10px] text-muted-foreground">Queued</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-semibold tabular-nums">{data?.processing ?? 0}</div>
            <div className="text-[10px] text-muted-foreground">Processing</div>
          </div>
        </div>
      )}
    </OpsCard>
  );
}

// ── 5. Latest /think Preview ───────────────────────────────────────────

export function ThinkPreviewCard() {
  const { data, isLoading } = useQuery({
    queryKey: BEBOSS_KEYS.think,
    queryFn: () => bebossApi.latestThink(),
    refetchInterval: 30_000,
  });

  const think: ThinkOutput | undefined = data?.query ? data : undefined;

  return (
    <OpsCard title="Latest /think" icon={MessageSquare}>
      {isLoading ? (
        <div className="h-12 flex items-center">
          <span className="text-xs text-muted-foreground animate-pulse">Loading...</span>
        </div>
      ) : !think ? (
        <p className="text-xs text-muted-foreground">No recent /think output.</p>
      ) : (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-foreground/80 line-clamp-1">{think.query}</p>
          <p className="text-xs text-muted-foreground line-clamp-3">{think.response}</p>
          <div className="flex justify-between text-[10px] text-muted-foreground/50">
            {think.model && <span>{think.model}</span>}
            {think.timestamp && <span>{timeAgo(think.timestamp)}</span>}
          </div>
        </div>
      )}
    </OpsCard>
  );
}

// ── 6. Live Event Feed ─────────────────────────────────────────────────

export function LiveEventFeed() {
  const { data, isLoading } = useQuery({
    queryKey: BEBOSS_KEYS.events,
    queryFn: () => bebossApi.events(20),
    refetchInterval: 5_000,
  });

  const events = Array.isArray(data) ? data : [];

  return (
    <OpsCard title="Live Event Feed" icon={Activity} className="col-span-full">
      {isLoading ? (
        <div className="h-20 flex items-center justify-center">
          <span className="text-xs text-muted-foreground animate-pulse">Connecting to event bus...</span>
        </div>
      ) : events.length === 0 ? (
        <p className="text-xs text-muted-foreground">No recent events.</p>
      ) : (
        <div className="max-h-64 overflow-y-auto scrollbar-auto-hide divide-y divide-border/50">
          {events.map((event) => (
            <div key={event.id} className="py-1.5 flex items-start gap-2 text-xs">
              <span className="shrink-0 mt-0.5">
                <EventTypeIcon type={event.type} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground truncate">{event.type}</span>
                  <span className="text-muted-foreground/50 shrink-0">{event.source}</span>
                </div>
                {event.payload && Object.keys(event.payload).length > 0 && (
                  <p className="text-muted-foreground/70 truncate mt-0.5">
                    {JSON.stringify(event.payload).slice(0, 120)}
                  </p>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground/50 shrink-0 tabular-nums">
                {timeAgo(event.timestamp)}
              </span>
            </div>
          ))}
        </div>
      )}
    </OpsCard>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────

function EventTypeIcon({ type }: { type: string }) {
  const lower = type.toLowerCase();
  if (lower.includes("error") || lower.includes("fail")) {
    return <XCircle className="h-3 w-3 text-[var(--beboss-error,#FF3B30)]" />;
  }
  if (lower.includes("warn")) {
    return <AlertTriangle className="h-3 w-3 text-[var(--beboss-warning,#FF9F0A)]" />;
  }
  if (lower.includes("success") || lower.includes("complete")) {
    return <CheckCircle className="h-3 w-3 text-[var(--beboss-success,#30D158)]" />;
  }
  return <Zap className="h-3 w-3 text-primary/60" />;
}

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function timeAgo(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const seconds = Math.floor((now - then) / 1000);
  if (isNaN(seconds) || seconds < 0) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

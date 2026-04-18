/**
 * BeBoss Operations Centre API client.
 * Fetches data from BrainsHQ, eventbus, and agent health endpoints.
 */

const BRAINSHQ_BASE = "/api/paperclip/brainshq";
const EVENTBUS_BASE = "/api/paperclip/eventbus";

// ── Types ──────────────────────────────────────────────────────────────

export interface BrainsHQHealth {
  status: "healthy" | "degraded" | "down";
  uptime_seconds?: number;
  version?: string;
  queue_depth?: number;
  entities_count?: number;
}

export interface ResourceStatus {
  cpu_percent?: number;
  memory_used_gb?: number;
  memory_total_gb?: number;
  swap_used_gb?: number;
  swap_total_gb?: number;
  disk_used_gb?: number;
  disk_total_gb?: number;
  containers_running?: number;
  containers_total?: number;
}

export interface AgentFleetStatus {
  healthy: number;
  warning: number;
  dead: number;
  total: number;
  agents: AgentHealthEntry[];
}

export interface AgentHealthEntry {
  name: string;
  status: "healthy" | "warning" | "dead";
  last_heartbeat?: string;
  uptime_seconds?: number;
}

export interface EventBusEvent {
  id: string;
  type: string;
  source: string;
  timestamp: string;
  payload?: Record<string, unknown>;
}

export interface ThinkOutput {
  query: string;
  response: string;
  timestamp: string;
  model?: string;
}

// ── Fetch helpers (direct fetch, proxied through BeBoss server) ───────

async function fetchBrainsHQ<T>(path: string): Promise<T> {
  try {
    const res = await fetch(`${BRAINSHQ_BASE}${path}`, {
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) throw new Error(`BrainsHQ ${path}: ${res.status}`);
    return res.json();
  } catch {
    // Return sensible defaults when BrainsHQ is unreachable
    return {} as T;
  }
}

async function fetchEventBus<T>(path: string): Promise<T> {
  try {
    const res = await fetch(`${EVENTBUS_BASE}${path}`, {
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) throw new Error(`EventBus ${path}: ${res.status}`);
    return res.json();
  } catch {
    return {} as T;
  }
}

// ── Public API ─────────────────────────────────────────────────────────

export const bebossApi = {
  /** BrainsHQ health status */
  health: () => fetchBrainsHQ<BrainsHQHealth>("/health"),

  /** Server resource status */
  resources: () => fetchBrainsHQ<ResourceStatus>("/resources/status"),

  /** Agent fleet health overview */
  fleet: () => fetchBrainsHQ<AgentFleetStatus>("/fleet/status"),

  /** Event bus depth */
  queueStatus: () => fetchBrainsHQ<{ depth: number; processing: number }>("/queue/status"),

  /** Latest /think output */
  latestThink: () => fetchBrainsHQ<ThinkOutput>("/think/latest"),

  /** Recent events from the event bus */
  events: (limit = 20) => fetchEventBus<EventBusEvent[]>(`/events?limit=${limit}`),

  /** Query BrainsHQ for context related to a topic */
  query: (q: string) =>
    fetchBrainsHQ<{ results: Array<{ content: string; source: string; score: number }> }>(
      `/query?q=${encodeURIComponent(q)}`
    ),
};

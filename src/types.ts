/**
 * Prodedify Platform API types (platform.v1).
 * Mirrors the public contracts — additive-only.
 */

export interface MachineStatus {
  status:
    | 'none'
    | 'provisioning'
    | 'active'
    | 'idle'
    | 'hibernated'
    | 'resuming'
    | 'error';
  preview_url: string | null;
  resume_count: number;
  expires_at: string | null;
}

export interface Agent {
  id: string;
  name: string;
  instructions: string | null;
  model: string | null;
  tier: 'lite' | 'standard' | 'max';
  status: 'active' | 'retired';
  machine: MachineStatus | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AgentCreateParams {
  name: string;
  instructions?: string;
  model?: string;
  tier?: 'lite' | 'standard' | 'max';
  metadata?: Record<string, unknown>;
}

export interface AgentUpdateParams {
  name?: string;
  instructions?: string;
  model?: string;
  tier?: 'lite' | 'standard' | 'max';
  metadata?: Record<string, unknown>;
}

export interface Run {
  id: string;
  agent_id: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'stopped';
  input: string | null;
  model: string | null;
  stream_url: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface RunCreateParams {
  input: string;
  model?: string;
  /** Makes retries safe: the same key returns the original run. */
  idempotencyKey?: string;
}

/** A platform.v1 stream event. */
export interface StreamEvent {
  schema: 'platform.v1';
  type:
    | 'token'
    | 'thinking'
    | 'tool_call_start'
    | 'tool_result'
    | 'file_created'
    | 'preview_ready'
    | 'file_download'
    | 'ask_user'
    | 'subagent_start'
    | 'subagent_done'
    | 'status'
    | 'done'
    | 'error'
    | 'heartbeat';
  data: Record<string, unknown>;
  timestamp: string | null;
  /** SSE cursor id (set by the SDK from the `id:` field). */
  id?: string;
}

export interface MemorySummary {
  decisions: number;
  knowledge_items: number;
  edges: number;
  recent_decisions: MemoryDecision[];
}

export interface MemoryDecision {
  id: string;
  summary: string;
  rationale: string | null;
  category: string | null;
  status: string;
  confidence: number;
  created_at: string;
}

export interface MemoryHit {
  kind: 'decision' | 'knowledge';
  id: string;
  summary: string;
  detail: string | null;
  score: number;
  created_at: string;
}

export interface FileContent {
  path: string;
  encoding: 'utf-8' | 'base64';
  content: string;
  size_bytes: number;
}

export interface UsageSummary {
  tier: string;
  credits: {
    subscription_remaining: number;
    bonus_remaining: number;
    total_remaining: number;
  };
  requests: {
    limit: number;
    used: number;
    remaining: number | null;
    period_start: string | null;
    period_end: string | null;
  };
  agents: { total: number; active: number };
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  secret: string | null;
  is_active: boolean;
  created_at: string;
}

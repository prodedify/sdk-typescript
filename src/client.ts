/**
 * Prodedify Platform SDK client.
 *
 * Durable AI engineers, as an API: create an agent once — it keeps its
 * machine, its memory, and its work history.
 */

import { streamRun } from './stream';
import type {
  Agent,
  AgentCreateParams,
  AgentUpdateParams,
  FileContent,
  MachineStatus,
  MemoryDecision,
  MemoryHit,
  MemorySummary,
  Run,
  RunCreateParams,
  StreamEvent,
  UsageSummary,
  WebhookEndpoint,
} from './types';

const DEFAULT_BASE_URL = 'https://api.prodedify.com/api/v1/platform';
const SDK_VERSION = '0.1.0';

export class ProdedifyError extends Error {
  constructor(
    public status: number,
    public detail: unknown
  ) {
    super(typeof detail === 'string' ? detail : JSON.stringify(detail));
    this.name = 'ProdedifyError';
  }
}

export interface ProdedifyOptions {
  apiKey: string;
  /** Override for self-hosted / local development. */
  baseUrl?: string;
}

export class Prodedify {
  private readonly apiKey: string;
  readonly baseUrl: string;

  constructor(options: ProdedifyOptions) {
    if (!options.apiKey?.startsWith('prod_sk_')) {
      throw new Error('A platform API key (prod_sk_...) is required.');
    }
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '');
  }

  headers(extra?: Record<string, string>): Record<string, string> {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': `prodedify-sdk-typescript/${SDK_VERSION}`,
      ...extra,
    };
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    extraHeaders?: Record<string, string>
  ): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: this.headers(extraHeaders),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      let detail: unknown;
      try {
        detail = ((await response.json()) as { detail?: unknown }).detail;
      } catch {
        detail = response.statusText;
      }
      throw new ProdedifyError(response.status, detail ?? response.statusText);
    }
    return (await response.json()) as T;
  }

  readonly agents = {
    create: (params: AgentCreateParams): Promise<Agent> =>
      this.request('POST', '/agents', params),

    list: (): Promise<{ agents: Agent[]; total: number }> =>
      this.request('GET', '/agents'),

    get: (agentId: string): Promise<Agent> =>
      this.request('GET', `/agents/${agentId}`),

    update: (agentId: string, params: AgentUpdateParams): Promise<Agent> =>
      this.request('PATCH', `/agents/${agentId}`, params),

    retire: (agentId: string): Promise<Agent> =>
      this.request('DELETE', `/agents/${agentId}`),

    machine: (agentId: string): Promise<MachineStatus> =>
      this.request('GET', `/agents/${agentId}/machine`),

    /** Resume a hibernated machine (~1-2s). */
    wake: (agentId: string): Promise<MachineStatus> =>
      this.request('POST', `/agents/${agentId}/machine/wake`),

    /** Read a file off the agent's machine (auto-resumes if hibernated). */
    readFile: (
      agentId: string,
      path: string,
      encoding: 'utf-8' | 'base64' = 'utf-8'
    ): Promise<FileContent> =>
      this.request(
        'GET',
        `/agents/${agentId}/files?path=${encodeURIComponent(path)}&encoding=${encoding}`
      ),
  };

  readonly runs = {
    create: (agentId: string, params: RunCreateParams): Promise<Run> => {
      const { idempotencyKey, ...body } = params;
      return this.request(
        'POST',
        `/agents/${agentId}/runs`,
        body,
        idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
      );
    },

    get: (runId: string): Promise<Run> => this.request('GET', `/runs/${runId}`),

    cancel: (runId: string): Promise<Run> =>
      this.request('POST', `/runs/${runId}/cancel`),

    /**
     * Stream a run's events (platform.v1) with automatic reconnection
     * via Last-Event-ID cursor resume.
     *
     * ```ts
     * for await (const event of prodedify.runs.stream(run.id)) {
     *   if (event.type === 'token') process.stdout.write(event.data.text as string);
     * }
     * ```
     */
    stream: (runId: string): AsyncGenerator<StreamEvent> =>
      streamRun(this, runId),
  };

  readonly memory = {
    summary: (agentId: string): Promise<MemorySummary> =>
      this.request('GET', `/agents/${agentId}/memory`),

    query: (
      agentId: string,
      query: string,
      limit = 10
    ): Promise<{ hits: MemoryHit[]; total: number }> =>
      this.request('POST', `/agents/${agentId}/memory/query`, { query, limit }),

    seedFact: (
      agentId: string,
      fact: {
        summary: string;
        detail?: string;
        category?: string;
        tags?: string[];
      }
    ): Promise<MemoryDecision> =>
      this.request('POST', `/agents/${agentId}/memory/facts`, fact),
  };

  readonly webhooks = {
    create: (url: string, events?: string[]): Promise<WebhookEndpoint> =>
      this.request('POST', '/webhooks', { url, events }),

    list: (): Promise<{ endpoints: WebhookEndpoint[]; total: number }> =>
      this.request('GET', '/webhooks'),

    delete: (endpointId: string): Promise<{ success: boolean }> =>
      this.request('DELETE', `/webhooks/${endpointId}`),
  };

  usage = (): Promise<UsageSummary> => this.request('GET', '/usage');
}

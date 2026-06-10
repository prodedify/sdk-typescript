/**
 * SSE streaming with Last-Event-ID cursor resume.
 */

import type { Prodedify } from './client';
import type { StreamEvent } from './types';

const MAX_RECONNECTS = 5;

export async function* streamRun(
  client: Prodedify,
  runId: string
): AsyncGenerator<StreamEvent> {
  let lastEventId: string | undefined;
  let reconnects = 0;

  while (true) {
    let response: Response;
    try {
      response = await fetch(`${client.baseUrl}/runs/${runId}/stream`, {
        headers: client.headers(
          lastEventId ? { 'Last-Event-ID': lastEventId } : undefined
        ),
      });
    } catch (err) {
      if (++reconnects > MAX_RECONNECTS) throw err;
      await sleep(1000 * reconnects);
      continue;
    }

    if (!response.ok || !response.body) {
      if (++reconnects > MAX_RECONNECTS) {
        throw new Error(`Stream failed with status ${response.status}`);
      }
      await sleep(1000 * reconnects);
      continue;
    }
    reconnects = 0;

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // SSE frames are separated by a blank line.
        let boundary: number;
        // eslint-disable-next-line no-cond-assign
        while ((boundary = buffer.indexOf('\n\n')) !== -1) {
          const frame = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);

          let id: string | undefined;
          let data: string | undefined;
          for (const line of frame.split('\n')) {
            if (line.startsWith('id: ')) id = line.slice(4);
            else if (line.startsWith('data: ')) data = line.slice(6);
            // comment lines (`: keepalive`) are ignored
          }
          if (!data) continue;

          if (id) lastEventId = id;
          const event = JSON.parse(data) as StreamEvent;
          if (id) event.id = id;
          yield event;

          if (event.type === 'done' || event.type === 'error') return;
        }
      }
      // Server closed without a terminal event — reconnect from cursor.
      if (++reconnects > MAX_RECONNECTS) return;
      await sleep(1000 * reconnects);
    } finally {
      reader.releaseLock();
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

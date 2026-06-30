import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { server, store } from './server';

let baseUrl = '';

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

beforeEach(() => {
  store.list().forEach((t) => store.remove(t.id));
});

interface TodoBody {
  id: number;
  title: string;
  done: boolean;
  priority: 'low' | 'medium' | 'high';
}

function isTodoBody(value: unknown): value is TodoBody {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'number' &&
    typeof v.title === 'string' &&
    typeof v.done === 'boolean' &&
    (v.priority === 'low' || v.priority === 'medium' || v.priority === 'high')
  );
}

describe('todo HTTP api priority', () => {
  it('POST /todos defaults priority to medium', async () => {
    const res = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'plain' }),
    });
    expect(res.status).toBe(201);
    const body: unknown = await res.json();
    if (!isTodoBody(body)) throw new Error('unexpected body shape');
    expect(body.priority).toBe('medium');
  });

  it('PATCH /todos/:id/priority updates a valid priority', async () => {
    const created = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'change me' }),
    });
    const createdBody: unknown = await created.json();
    if (!isTodoBody(createdBody)) throw new Error('unexpected body shape');

    const res = await fetch(`${baseUrl}/todos/${createdBody.id}/priority`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ priority: 'high' }),
    });
    expect(res.status).toBe(200);
    const body: unknown = await res.json();
    if (!isTodoBody(body)) throw new Error('unexpected body shape');
    expect(body.priority).toBe('high');
    expect(body.id).toBe(createdBody.id);
  });

  it('PATCH /todos/:id/priority rejects an invalid priority with 400', async () => {
    const created = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'bad' }),
    });
    const createdBody: unknown = await created.json();
    if (!isTodoBody(createdBody)) throw new Error('unexpected body shape');

    const res = await fetch(`${baseUrl}/todos/${createdBody.id}/priority`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ priority: 'urgent' }),
    });
    expect(res.status).toBe(400);
  });

  it('PATCH /todos/:id/priority returns 404 for an unknown id', async () => {
    const res = await fetch(`${baseUrl}/todos/9999/priority`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ priority: 'low' }),
    });
    expect(res.status).toBe(404);
  });
});

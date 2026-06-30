import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { server, store } from '../src/server';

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
}

function isTodoBody(value: unknown): value is TodoBody {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'number' && typeof v.title === 'string' && typeof v.done === 'boolean';
}

describe('todo HTTP api', () => {
  it('POST /todos ignores client-supplied id and done', async () => {
    const res = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'real', id: 999, done: true }),
    });
    expect(res.status).toBe(201);
    const body: unknown = await res.json();
    if (!isTodoBody(body)) throw new Error('unexpected body shape');
    expect(body.id).not.toBe(999);
    expect(body.done).toBe(false);
    expect(body.title).toBe('real');
  });

  it('POST /todos with missing title returns 400', async () => {
    const res = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(400);
  });

  it('POST /todos/:id/toggle twice flips done back to false', async () => {
    const created = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'flip me' }),
    });
    const createdBody: unknown = await created.json();
    if (!isTodoBody(createdBody)) throw new Error('unexpected body shape');
    const { id } = createdBody;

    const first = await fetch(`${baseUrl}/todos/${id}/toggle`, { method: 'POST' });
    const firstBody: unknown = await first.json();
    if (!isTodoBody(firstBody)) throw new Error('unexpected body shape');
    expect(firstBody.done).toBe(true);

    const second = await fetch(`${baseUrl}/todos/${id}/toggle`, { method: 'POST' });
    const secondBody: unknown = await second.json();
    if (!isTodoBody(secondBody)) throw new Error('unexpected body shape');
    expect(secondBody.done).toBe(false);
  });

  it('POST /todos with oversize body returns 413', async () => {
    const big = 'x'.repeat(70 * 1024);
    const res = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: big }),
    });
    expect(res.status).toBe(413);
  });

  it('POST /todos with oversize title returns 400', async () => {
    const title = 'y'.repeat(1025);
    const res = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    expect(res.status).toBe(400);
  });

  it('GET /todos/stats returns counts', async () => {
    const titles = ['a', 'b', 'c'];
    const ids: number[] = [];
    for (const title of titles) {
      const res = await fetch(`${baseUrl}/todos`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      const body: unknown = await res.json();
      if (!isTodoBody(body)) throw new Error('unexpected body shape');
      ids.push(body.id);
    }
    await fetch(`${baseUrl}/todos/${ids[0]}/toggle`, { method: 'POST' });

    const res = await fetch(`${baseUrl}/todos/stats`);
    expect(res.status).toBe(200);
    const body: unknown = await res.json();
    expect(body).toEqual({ total: 3, done: 1, pending: 2 });
  });

  it('PATCH /todos/:id/priority updates priority and returns the todo', async () => {
    const created = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'prio' }),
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
    expect((body as TodoBody & { priority: string }).priority).toBe('high');
    expect(body.id).toBe(createdBody.id);
  });

  it('PATCH /todos/:id/priority with invalid value returns 400', async () => {
    const created = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'prio' }),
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

  it('PATCH /todos/:id/priority with unknown id returns 404', async () => {
    const res = await fetch(`${baseUrl}/todos/9999/priority`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ priority: 'low' }),
    });
    expect(res.status).toBe(404);
  });

  it('DELETE /todos/:id returns 204 with an empty body', async () => {
    const created = await fetch(`${baseUrl}/todos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'temp' }),
    });
    const createdBody: unknown = await created.json();
    if (!isTodoBody(createdBody)) throw new Error('unexpected body shape');

    const res = await fetch(`${baseUrl}/todos/${createdBody.id}`, { method: 'DELETE' });
    expect(res.status).toBe(204);
    const text = await res.text();
    expect(text).toBe('');
  });
});

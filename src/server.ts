import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

import { TodoStore, type Priority } from './store';

export const store = new TodoStore();

const MAX_BODY_BYTES = 64 * 1024;
const MAX_TITLE_LENGTH = 1024;

type ReadBodyResult = { ok: true; data: string } | { ok: false; reason: 'too_large' };

function send(res: ServerResponse, code: number, body: unknown): void {
  const json = JSON.stringify(body);
  res.writeHead(code, { 'content-type': 'application/json' });
  res.end(json);
}

function sendNoContent(res: ServerResponse): void {
  res.writeHead(204);
  res.end();
}

function readBody(req: IncomingMessage): Promise<ReadBodyResult> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;
    const finish = (result: ReadBodyResult): void => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        req.destroy();
        finish({ ok: false, reason: 'too_large' });
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => finish({ ok: true, data: Buffer.concat(chunks).toString('utf8') }));
    req.on('error', () => finish({ ok: false, reason: 'too_large' }));
  });
}

async function readBodyOr413(req: IncomingMessage, res: ServerResponse): Promise<string | null> {
  const lenHeader = req.headers['content-length'];
  if (typeof lenHeader === 'string') {
    const len = Number(lenHeader);
    if (Number.isFinite(len) && len > MAX_BODY_BYTES) {
      send(res, 413, { error: 'payload too large' });
      req.destroy();
      return null;
    }
  }
  const result = await readBody(req);
  if (!result.ok) {
    if (!res.headersSent) send(res, 413, { error: 'payload too large' });
    return null;
  }
  return result.data;
}

const ALLOWED_PRIORITIES: ReadonlySet<Priority> = new Set(['low', 'medium', 'high']);

function parsePriority(raw: string): Priority | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (typeof parsed !== 'object' || parsed === null) return undefined;
  const priority = (parsed as { priority?: unknown }).priority;
  if (typeof priority !== 'string') return undefined;
  if (!ALLOWED_PRIORITIES.has(priority as Priority)) return undefined;
  return priority as Priority;
}

function parseTitle(raw: string): string | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (typeof parsed !== 'object' || parsed === null) return undefined;
  const title = (parsed as { title?: unknown }).title;
  if (typeof title !== 'string' || title.length === 0) return undefined;
  if (title.length > MAX_TITLE_LENGTH) return undefined;
  return title;
}

export const server = createServer(async (req, res) => {
  const url = req.url ?? '/';
  const method = req.method ?? 'GET';

  if (method === 'GET' && url === '/todos') {
    return send(res, 200, store.list());
  }

  if (method === 'GET' && url === '/todos/stats') {
    return send(res, 200, store.stats());
  }

  if (method === 'POST' && url === '/todos') {
    const raw = await readBodyOr413(req, res);
    if (raw === null) return;
    const title = parseTitle(raw);
    if (title === undefined) return send(res, 400, { error: 'title required' });
    const todo = store.add(title);
    return send(res, 201, todo);
  }

  const match = /^\/todos\/(\d+)$/.exec(url);
  if (match) {
    const id = Number(match[1]);
    if (method === 'GET') {
      const todo = store.get(id);
      return todo ? send(res, 200, todo) : send(res, 404, { error: 'not found' });
    }
    if (method === 'DELETE') {
      return store.remove(id) ? sendNoContent(res) : send(res, 404, { error: 'not found' });
    }
    if (method === 'PATCH') {
      const raw = await readBodyOr413(req, res);
      if (raw === null) return;
      const title = parseTitle(raw);
      if (title === undefined) return send(res, 400, { error: 'title required' });
      const todo = store.rename(id, title);
      return todo ? send(res, 200, todo) : send(res, 404, { error: 'not found' });
    }
  }

  const toggle = /^\/todos\/(\d+)\/toggle$/.exec(url);
  if (toggle && method === 'POST') {
    const todo = store.toggle(Number(toggle[1]));
    return todo ? send(res, 200, todo) : send(res, 404, { error: 'not found' });
  }

  const priority = /^\/todos\/(\d+)\/priority$/.exec(url);
  if (priority && method === 'PATCH') {
    const raw = await readBodyOr413(req, res);
    if (raw === null) return;
    const value = parsePriority(raw);
    if (value === undefined) return send(res, 400, { error: 'invalid priority' });
    const todo = store.setPriority(Number(priority[1]), value);
    return todo ? send(res, 200, todo) : send(res, 404, { error: 'not found' });
  }

  send(res, 404, { error: 'not found' });
});

if (process.argv[1] && process.argv[1].endsWith('server.ts')) {
  const port = Number(process.env.PORT ?? 3000);
  server.listen(port, () => console.log(`todo api on :${port}`));
}

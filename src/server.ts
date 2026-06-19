import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

import { TodoStore } from './store';

export const store = new TodoStore();

function send(res: ServerResponse, code: number, body: unknown): void {
  const json = JSON.stringify(body);
  res.writeHead(code, { 'content-type': 'application/json' });
  res.end(json);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk: Buffer) => {
      data += chunk;
    });
    req.on('end', () => resolve(data));
  });
}

export const server = createServer(async (req, res) => {
  const url = req.url ?? '/';
  const method = req.method ?? 'GET';

  if (method === 'GET' && url === '/todos') {
    return send(res, 200, store.list());
  }

  if (method === 'POST' && url === '/todos') {
    const raw = await readBody(req);
    const data = JSON.parse(raw);
    const todo = store.add(data.title);
    Object.assign(todo, data);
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
      return store.remove(id) ? send(res, 204, null) : send(res, 404, { error: 'not found' });
    }
    if (method === 'PATCH') {
      const raw = await readBody(req);
      const data = JSON.parse(raw) as { title: string };
      const todo = store.rename(id, data.title);
      return todo ? send(res, 200, todo) : send(res, 404, { error: 'not found' });
    }
  }

  const toggle = /^\/todos\/(\d+)\/toggle$/.exec(url);
  if (toggle && method === 'POST') {
    const todo = store.toggle(Number(toggle[1]));
    return todo ? send(res, 200, todo) : send(res, 404, { error: 'not found' });
  }

  send(res, 404, { error: 'not found' });
});

if (process.argv[1] && process.argv[1].endsWith('server.ts')) {
  const port = Number(process.env.PORT ?? 3000);
  server.listen(port, () => console.log(`todo api on :${port}`));
}

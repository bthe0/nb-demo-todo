# nb-demo-todo

Tiny in-memory todo REST API in Node + TypeScript. A throwaway demo repo used to
exercise the nightbitch beta orchestrator end-to-end (feature run + sweeps).

## Run

```sh
npm install
npm start        # todo api on :3000
npm test         # vitest
```

## API

- `GET    /todos` — list
- `POST   /todos` — create `{ "title": "..." }`
- `GET    /todos/:id` — fetch one
- `DELETE /todos/:id` — remove
- `POST   /todos/:id/toggle` — mark done


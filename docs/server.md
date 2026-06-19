# Server: Request Handling & Input Limits

## Overview
HTTP server in `src/server.ts` handles the todo REST API. Request processing enforces strict input limits to prevent memory exhaustion (DoS) and unsafe state mutations.

## Input-Size Limits

**Constants:**
- `MAX_BODY_BYTES = 65536` (64 KB): HTTP request body size cap.
- `MAX_TITLE_LENGTH = 1024`: JSON title field length cap.

**Enforcement:**
- `readBodyOr413()`: Two-stage gate on POST `/todos` and PATCH `/todos/:id`.
  1. **Upfront check**: If `content-length` header is numeric and exceeds MAX_BODY_BYTES, return HTTP 413 immediately without streaming.
  2. **Mid-stream check**: If streaming body exceeds MAX_BODY_BYTES, call `req.destroy()` to abort, resolve with 413.
- `parseTitle()`: Rejects titles longer than MAX_TITLE_LENGTH before passing to store.

## readBody Contract

`readBody(req)` returns a discriminated union:
```
{ ok: true; data: string }  // Complete body as UTF-8 string
| { ok: false; reason: 'too_large' }  // Exceeded MAX_BODY_BYTES during streaming
```

**Implementation:**
- Accumulates chunks in `Buffer[]` with running byte counter (`total`).
- On overflow: destroys request stream, sets `settled` flag (single-resolve guard), returns error.
- On stream end: concatenates buffers, converts to UTF-8.
- Guards against multiple resolutions (settled flag + early return on data/end after overflow).

## parseTitle Bounds

`parseTitle(raw: string)` extracts and validates the title JSON field:
1. JSON parse (reject if invalid).
2. Type check: expects `{ title: string }` object.
3. Length check: rejects if `title.length === 0` or `title.length > MAX_TITLE_LENGTH`.
4. Returns `string` on success, `undefined` on any validation failure.

Endpoints return HTTP 400 with `{ error: 'title required' }` if parseTitle returns undefined.

## PATCH /todos/:id — Rename Todo

**Request:**
- Path: `/todos/:id` (integer id)
- Body: `{ title: string }` — non-empty, max 1024 chars

**Responses:**
- `200 OK` + updated Todo (id and done preserved, title mutated in-place)
- `404 {"error":"not found"}` if id does not exist
- `400 {"error":"title required"}` if title is missing, empty, or exceeds 1024 chars
- `413 {"error":"payload too large"}` if request body exceeds 64 KB

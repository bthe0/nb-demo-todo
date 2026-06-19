import { describe, expect, it } from 'vitest';

import { TodoStore } from '../src/store';

describe('TodoStore', () => {
  it('adds and lists todos', () => {
    const s = new TodoStore();
    const a = s.add('buy milk');
    const b = s.add('walk dog');
    expect(a.id).toBe(1);
    expect(b.id).toBe(2);
    expect(s.list()).toHaveLength(2);
    expect(a.done).toBe(false);
  });

  it('gets a todo by id', () => {
    const s = new TodoStore();
    const a = s.add('task');
    expect(s.get(a.id)?.title).toBe('task');
    expect(s.get(999)).toBeUndefined();
  });

  it('removes a todo', () => {
    const s = new TodoStore();
    const a = s.add('task');
    expect(s.remove(a.id)).toBe(true);
    expect(s.remove(a.id)).toBe(false);
    expect(s.list()).toHaveLength(0);
  });

  it('marks a todo done', () => {
    const s = new TodoStore();
    const a = s.add('task');
    expect(s.toggle(a.id)?.done).toBe(true);
    expect(s.toggle(999)).toBeUndefined();
  });
});

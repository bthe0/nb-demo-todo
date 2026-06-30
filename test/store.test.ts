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
    expect(s.toggle(a.id)?.done).toBe(false);
    expect(s.toggle(999)).toBeUndefined();
  });

  it('renames a todo', () => {
    const s = new TodoStore();
    const a = s.add('old title');
    const renamed = s.rename(a.id, 'new title');
    expect(renamed?.title).toBe('new title');
    expect(s.get(a.id)?.title).toBe('new title');
  });

  it('returns undefined when renaming a missing id', () => {
    const s = new TodoStore();
    expect(s.rename(999, 'whatever')).toBeUndefined();
  });

  it('defaults new todos to medium priority', () => {
    const s = new TodoStore();
    const a = s.add('task');
    expect(a.priority).toBe('medium');
    expect(s.get(a.id)?.priority).toBe('medium');
  });

  it('accepts an explicit priority on add', () => {
    const s = new TodoStore();
    const a = s.add('urgent', 'high');
    expect(a.priority).toBe('high');
  });

  it('setPriority updates and returns the todo', () => {
    const s = new TodoStore();
    const a = s.add('task');
    const updated = s.setPriority(a.id, 'low');
    expect(updated?.priority).toBe('low');
    expect(s.get(a.id)?.priority).toBe('low');
  });

  it('setPriority returns undefined for unknown id', () => {
    const s = new TodoStore();
    expect(s.setPriority(999, 'high')).toBeUndefined();
  });

  it('reports stats for an empty store', () => {
    const s = new TodoStore();
    expect(s.stats()).toEqual({ total: 0, done: 0, pending: 0 });
  });

  it('reports stats reflecting adds and toggles', () => {
    const s = new TodoStore();
    const a = s.add('one');
    s.add('two');
    s.add('three');
    expect(s.stats()).toEqual({ total: 3, done: 0, pending: 3 });
    s.toggle(a.id);
    expect(s.stats()).toEqual({ total: 3, done: 1, pending: 2 });
    s.toggle(a.id);
    expect(s.stats()).toEqual({ total: 3, done: 0, pending: 3 });
  });
});

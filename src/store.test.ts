import { describe, expect, it } from 'vitest';

import { TodoStore } from './store';

describe('TodoStore priority', () => {
  it('defaults new todos to medium priority', () => {
    const s = new TodoStore();
    const a = s.add('default');
    expect(a.priority).toBe('medium');
  });

  it('respects an explicit priority on add', () => {
    const s = new TodoStore();
    expect(s.add('low one', 'low').priority).toBe('low');
    expect(s.add('high one', 'high').priority).toBe('high');
  });

  it('setPriority updates an existing todo', () => {
    const s = new TodoStore();
    const a = s.add('task');
    const updated = s.setPriority(a.id, 'high');
    expect(updated?.priority).toBe('high');
    expect(s.get(a.id)?.priority).toBe('high');
  });

  it('setPriority returns undefined for an unknown id', () => {
    const s = new TodoStore();
    expect(s.setPriority(999, 'low')).toBeUndefined();
  });
});

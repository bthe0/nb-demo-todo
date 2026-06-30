import { describe, expect, it } from 'vitest';

import { TodoStore } from './store';

describe('TodoStore priority', () => {
  it('defaults priority to medium when adding', () => {
    const s = new TodoStore();
    const a = s.add('task');
    expect(a.priority).toBe('medium');
  });

  it('setPriority updates and returns the todo', () => {
    const s = new TodoStore();
    const a = s.add('task');
    const updated = s.setPriority(a.id, 'high');
    expect(updated?.priority).toBe('high');
    expect(s.get(a.id)?.priority).toBe('high');
  });

  it('setPriority returns undefined for a missing id', () => {
    const s = new TodoStore();
    expect(s.setPriority(999, 'low')).toBeUndefined();
  });
});

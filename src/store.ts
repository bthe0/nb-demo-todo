export type Priority = 'low' | 'medium' | 'high';

export const PRIORITIES: readonly Priority[] = ['low', 'medium', 'high'];

export function isPriority(value: unknown): value is Priority {
  return value === 'low' || value === 'medium' || value === 'high';
}

export interface Todo {
  id: number;
  title: string;
  done: boolean;
  priority: Priority;
}

/** In-memory todo store. Single-process; not persisted. */
export class TodoStore {
  private items = new Map<number, Todo>();
  private seq = 1;

  add(title: string, priority: Priority = 'medium'): Todo {
    const todo: Todo = { id: this.seq++, title, done: false, priority };
    this.items.set(todo.id, todo);
    return todo;
  }

  list(): Todo[] {
    return [...this.items.values()];
  }

  get(id: number): Todo | undefined {
    return this.items.get(id);
  }

  remove(id: number): boolean {
    return this.items.delete(id);
  }

  toggle(id: number): Todo | undefined {
    const todo = this.items.get(id);
    if (!todo) return undefined;
    todo.done = !todo.done;
    return todo;
  }

  rename(id: number, title: string): Todo | undefined {
    const todo = this.items.get(id);
    if (!todo) return undefined;
    todo.title = title;
    return todo;
  }

  setPriority(id: number, priority: Priority): Todo | undefined {
    const todo = this.items.get(id);
    if (!todo) return undefined;
    todo.priority = priority;
    return todo;
  }

  stats(): { total: number; done: number; pending: number } {
    let done = 0;
    for (const todo of this.items.values()) {
      if (todo.done) done++;
    }
    const total = this.items.size;
    return { total, done, pending: total - done };
  }
}

export interface Todo {
  id: number;
  title: string;
  done: boolean;
}

/** In-memory todo store. Single-process; not persisted. */
export class TodoStore {
  private items = new Map<number, Todo>();
  private seq = 1;

  add(title: string): Todo {
    const todo: Todo = { id: this.seq++, title, done: false };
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

  /** Renames a todo item. */
  rename(id: number, title: string): Todo | undefined {
    const todo = this.items.get(id);
    if (!todo) return undefined;
    todo.title = title;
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

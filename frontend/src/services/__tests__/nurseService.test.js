import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../api.js', () => ({
  api: mockApi,
}));

import {
  createTodo,
  deleteTodo,
  getActiveTodos,
  getCompletedTodos,
  getNurseTodos,
  toggleTodoComplete,
  updateTodo,
} from '../nurseService';

describe('nurseService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('gets all nurse todos', () => {
    getNurseTodos();
    expect(mockApi.get).toHaveBeenCalledWith('/nurse/todos/');
  });

  it('gets active todos', () => {
    getActiveTodos();
    expect(mockApi.get).toHaveBeenCalledWith('/nurse/todos/active/');
  });

  it('gets completed todos', () => {
    getCompletedTodos();
    expect(mockApi.get).toHaveBeenCalledWith('/nurse/todos/completed/');
  });

  it('creates todo', () => {
    const payload = { task_description: 'Check vitals' };
    createTodo(payload);
    expect(mockApi.post).toHaveBeenCalledWith('/nurse/todos/', payload);
  });

  it('updates todo', () => {
    const payload = { completed: true };
    updateTodo(3, payload);
    expect(mockApi.patch).toHaveBeenCalledWith('/nurse/todos/3/', payload);
  });

  it('deletes todo', () => {
    deleteTodo(3);
    expect(mockApi.delete).toHaveBeenCalledWith('/nurse/todos/3/');
  });

  it('toggles todo completion', () => {
    toggleTodoComplete(3);
    expect(mockApi.post).toHaveBeenCalledWith('/nurse/todos/3/toggle_complete/');
  });
});

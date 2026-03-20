import { Task, TaskStatus } from '../models/index.js';

export class BacklogManager {
  private tasks: Map<string, Task> = new Map();

  addTask(task: Task): void {
    this.tasks.set(task.id, task);
  }

  updateStatus(taskId: string, status: TaskStatus): Task | null {
    const task = this.tasks.get(taskId);
    if (!task) return null;
    const updated = { ...task, status, updatedAt: new Date() };
    this.tasks.set(taskId, updated);
    return updated;
  }

  findTask(taskId: string): Task | null {
    return this.tasks.get(taskId) ?? null;
  }

  getAllTasks(): Task[] {
    return Array.from(this.tasks.values());
  }

  getTasksByAgent(agentType: string): Task[] {
    return Array.from(this.tasks.values()).filter(t => t.assignedTo === agentType);
  }
}

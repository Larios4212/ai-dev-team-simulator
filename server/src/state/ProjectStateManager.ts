import { Project, Sprint } from '../models/index.js';
import { v4 as uuidv4 } from 'uuid';

export class ProjectStateManager {
  private project: Project | null = null;
  private sprints: Map<string, Sprint> = new Map();

  createProject(description: string): Project {
    this.project = {
      id: uuidv4(),
      name: description.slice(0, 50),
      description,
      status: 'PLANNING',
      currentSprintId: null,
      createdAt: new Date(),
    };
    return this.project;
  }

  setProjectActive(): void {
    if (this.project) this.project.status = 'ACTIVE';
  }

  addSprint(sprint: Sprint): void {
    this.sprints.set(sprint.id, sprint);
    if (this.project) this.project.currentSprintId = sprint.id;
  }

  getProject(): Project | null {
    return this.project;
  }
}

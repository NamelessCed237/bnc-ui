import type { Id, ResourceIcon } from '../resources/types';
import type { I18nText } from '../text';

export interface TaskPerson {
  id: Id;
  name: string;
  avatar?: string;
}

export interface TaskAttachment {
  id: Id;
  name: string;
  url?: string;
  /** Taille en octets. */
  size?: number;
}

export interface TaskSubtask {
  id: Id;
  title: string;
  description?: string;
  done?: boolean;
  assignee?: TaskPerson;
  dueDate?: string;
}

export interface TaskComment {
  id: Id;
  author: TaskPerson;
  text: string;
  createdAt: string;
}

export interface TaskActivity {
  id: Id;
  author?: TaskPerson;
  text: string;
  createdAt: string;
}

export interface TaskItem {
  id: Id;
  title: string;
  /** Clé de la colonne (`TaskColumn.key`). */
  status: string;
  description?: string;
  /** De 1 (faible) à 10 (urgent). */
  priority?: number;
  /** Étiquette. `color` : couleur antd (`purple`, `magenta`…) ou code hexadécimal. */
  category?: { label: string; color?: string };
  /** URL de l'image affichée sur la carte. */
  cover?: string;
  assignees?: TaskPerson[];
  /** Avancement en %. Absent : part des sous-tâches terminées. */
  progress?: number;
  createdAt?: string;
  dueDate?: string;
  /** Position dans la colonne (croissante). Un déplacement n'écrit que la tâche déplacée. */
  order?: number;
  attachments?: TaskAttachment[];
  subtasks?: TaskSubtask[];
  comments?: TaskComment[];
  activities?: TaskActivity[];
}

export type TaskPatch = Partial<Omit<TaskItem, 'id'>>;

export interface TaskColumn {
  key: string;
  title: I18nText;
  icon?: ResourceIcon;
  /** Colonne des tâches terminées : leurs échéances passées ne sont plus signalées. */
  done?: boolean;
}

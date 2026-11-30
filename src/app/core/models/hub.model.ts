export type FolderKey = 'guidelines' | 'agents' | 'skills';

/** One document, agent definition or skill stored in a library folder. */
export interface LibraryItem {
  id: string;
  folder: FolderKey;
  /** Insurance provider (guidelines), agent type (agents) or skill type (skills). */
  group: string;
  name: string;
  version: string;
  description: string;
  fileName?: string;
  fileSize?: number;
  /** Incremented on every update. */
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface KeyValuePair {
  id: string;
  key: string;
  value: string;
  source: string;
  updatedAt: string;
}

export type ConstraintKind = 'hard' | 'soft';
export type EvaluationResult = 'pass' | 'fail' | 'indeterminate';

export interface Evaluation {
  id: string;
  subject: string;
  rule: string;
  constraint: ConstraintKind;
  result: EvaluationResult;
  detail?: string;
}

export interface FolderConfig {
  key: FolderKey;
  title: string;
  singular: string;
  subtitle: string;
  groupLabel: string;
  groupHint: string;
  suggestions: string[];
  accept: string;
  fileRequired: boolean;
}

export const FOLDERS: Record<FolderKey, FolderConfig> = {
  guidelines: {
    key: 'guidelines',
    title: 'Insurance provider guidelines',
    singular: 'guideline',
    subtitle: 'Guideline documents, filed by insurance provider.',
    groupLabel: 'Insurance provider',
    groupHint: 'Documents with the same provider are filed together.',
    suggestions: [],
    accept: '.pdf,.doc,.docx,.txt,.md',
    fileRequired: true,
  },
  agents: {
    key: 'agents',
    title: 'Agents',
    singular: 'agent',
    subtitle: 'Agent definitions, filed by agent type. Use Update to replace a file or bump a version.',
    groupLabel: 'Agent type',
    groupHint: 'Pick a type or enter a new one.',
    suggestions: ['Extraction', 'Validation', 'Adjudication', 'Orchestrator', 'Summarization'],
    accept: '.json,.yaml,.yml,.md,.txt',
    fileRequired: false,
  },
  skills: {
    key: 'skills',
    title: 'Skills',
    singular: 'skill',
    subtitle: 'Skills agents can use, filed by skill type. Use Update to replace a file or bump a version.',
    groupLabel: 'Skill type',
    groupHint: 'Pick a type or enter a new one.',
    suggestions: ['Rule', 'Tool', 'Prompt', 'Workflow'],
    accept: '.md,.json,.yaml,.yml,.txt',
    fileRequired: false,
  },
};

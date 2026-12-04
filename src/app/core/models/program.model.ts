/** A program (for example "Texas FAIR Plan POA") that owns one match skill and one score skill. */
export interface Program {
  id: string;
  name: string;
  description?: string;
}

export type SkillKind = 'match' | 'score';

export const SKILL_KINDS: Record<SkillKind, { label: string; hint: string }> = {
  match: { label: 'Match Skill', hint: 'Eligibility constraints and the match decision' },
  score: { label: 'Score Skill', hint: 'Match-strength score and calculation' },
};

/** One markdown skill file belonging to a program. */
export interface SkillFile {
  programId: string;
  kind: SkillKind;
  fileName: string;
  content: string;
  updatedAt?: string;
  /** Fingerprint of this version; sent back as baseEtag so a save can detect someone else's change. */
  etag: string;
  /** Short git commit id when this save was also committed to the content repo. */
  commit?: string | null;
}

/** The agent YAML that belongs to a program (read-only in the UI). */
export interface AgentFile {
  programId: string;
  fileName: string;
  content: string;
  updatedAt?: string;
}

import type { ResponseSnapshot } from './http.js';

export type DiffLineKind = 'unchanged' | 'added' | 'removed';

export interface DiffLine {
  readonly kind: DiffLineKind;
  readonly lineNumberLeft: number | null;
  readonly lineNumberRight: number | null;
  readonly content: string;
}

export interface HeaderDiffEntry {
  readonly key: string;
  readonly kind: 'unchanged' | 'added' | 'removed' | 'modified';
  readonly leftValue: string | null;
  readonly rightValue: string | null;
}

export interface ResponseDiffSummary {
  readonly statusLeft: number;
  readonly statusRight: number;
  readonly durationDeltaMs: number;
  readonly sizeDeltaBytes: number;
  readonly addedLines: number;
  readonly removedLines: number;
  readonly unchangedLines: number;
}

export interface ResponseDiffSnapshot {
  readonly leftId: string;
  readonly rightId: string;
  readonly isJsonStructured: boolean;
  readonly summary: ResponseDiffSummary;
  readonly headerDiffs: readonly HeaderDiffEntry[];
  readonly bodyLines: readonly DiffLine[];
}

export interface DiffEnginePort {
  diff(left: ResponseSnapshot, right: ResponseSnapshot): ResponseDiffSnapshot;
}

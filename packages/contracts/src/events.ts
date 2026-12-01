import type { HttpMethod } from './http.js';

export interface HttpInFlightEvent {
  readonly type: 'http.in_flight';
  readonly requestId: string;
  readonly method: HttpMethod;
  readonly url: string;
  readonly timestampMs: number;
}

export interface HttpCompletedEvent {
  readonly type: 'http.completed';
  readonly requestId: string;
  readonly status: number;
  readonly durationMs: number;
  readonly sizeBytes: number;
  readonly timestampMs: number;
}

export interface HttpFailedEvent {
  readonly type: 'http.failed';
  readonly requestId: string;
  readonly message: string;
  readonly aborted: boolean;
  readonly timestampMs: number;
}

export interface CurlImportedEvent {
  readonly type: 'curl.imported';
  readonly requestId: string;
  readonly warningCount: number;
  readonly timestampMs: number;
}

export interface CurlExportedEvent {
  readonly type: 'curl.exported';
  readonly requestId: string;
  readonly timestampMs: number;
}

export interface WorkspaceSavedEvent {
  readonly type: 'workspace.saved';
  readonly entity: 'collection' | 'request' | 'env' | 'history' | 'import';
  readonly timestampMs: number;
}

export interface DiffComputedEvent {
  readonly type: 'diff.computed';
  readonly leftId: string;
  readonly rightId: string;
  readonly timestampMs: number;
}

export interface ThemeChangedEvent {
  readonly type: 'ui.theme_changed';
  readonly theme: 'dark-terminal' | 'paper-light';
  readonly crtEnabled: boolean;
  readonly timestampMs: number;
}

export type DomainEvent =
  | HttpInFlightEvent
  | HttpCompletedEvent
  | HttpFailedEvent
  | CurlImportedEvent
  | CurlExportedEvent
  | WorkspaceSavedEvent
  | DiffComputedEvent
  | ThemeChangedEvent;

export type EventUnsubscribe = () => void;

export interface DomainEventBus {
  emit(event: DomainEvent): void;
  subscribe(listener: (event: DomainEvent) => void): EventUnsubscribe;
}

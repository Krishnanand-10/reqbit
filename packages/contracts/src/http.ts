export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface KeyValuePair {
  readonly id: string;
  readonly key: string;
  readonly value: string;
  readonly enabled: boolean;
}

export type RequestBodyMode = 'none' | 'json' | 'raw' | 'form';

export interface RequestBody {
  readonly mode: RequestBodyMode;
  readonly raw: string;
  readonly form: readonly KeyValuePair[];
}

export interface RequestDraft {
  readonly id: string;
  readonly name: string;
  readonly method: HttpMethod;
  readonly url: string;
  readonly queryParams: readonly KeyValuePair[];
  readonly headers: readonly KeyValuePair[];
  readonly body: RequestBody;
}

export interface ResponseTelemetry {
  readonly durationMs: number;
  readonly sizeBytes: number;
  readonly startedAtIso: string;
  readonly completedAtIso: string;
}

export interface ResponseSnapshot {
  readonly id: string;
  readonly requestId: string;
  readonly status: number;
  readonly statusText: string;
  readonly ok: boolean;
  readonly url: string;
  readonly headers: readonly KeyValuePair[];
  readonly bodyText: string;
  readonly contentType: string | null;
  readonly telemetry: ResponseTelemetry;
}

export interface AbortSignalLike {
  readonly aborted: boolean;
  addEventListener?(type: 'abort', listener: () => void): void;
  removeEventListener?(type: 'abort', listener: () => void): void;
}

export interface HttpExecuteOptions {
  readonly signal?: AbortSignalLike;
  readonly timeoutMs?: number;
}

export interface HttpRunnerPort {
  execute(request: RequestDraft, options?: HttpExecuteOptions): Promise<ResponseSnapshot>;
}

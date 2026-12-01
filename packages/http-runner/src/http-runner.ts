import type {
  DomainEventBus,
  HttpExecuteOptions,
  HttpRunnerPort,
  KeyValuePair,
  RequestDraft,
  ResponseSnapshot,
} from '@reqbit/contracts';

export interface HttpRunnerDeps {
  readonly fetchFn?: typeof fetch;
  readonly nowFn?: () => number;
  readonly dateNowFn?: () => number;
  readonly eventBus?: DomainEventBus;
}

function buildFinalUrl(request: RequestDraft): string {
  const enabledParams = request.queryParams.filter((p) => p.enabled && p.key.length > 0);
  if (enabledParams.length === 0) {
    return request.url;
  }
  const qs = enabledParams
    .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
    .join('&');
  return `${request.url}${request.url.includes('?') ? '&' : '?'}${qs}`;
}

function buildHeaders(request: RequestDraft): Record<string, string> {
  const headers: Record<string, string> = {};
  let hasContentType = false;

  for (const h of request.headers) {
    if (!h.enabled || h.key.trim().length === 0) continue;
    headers[h.key.trim()] = h.value;
    if (h.key.trim().toLowerCase() === 'content-type') {
      hasContentType = true;
    }
  }

  if (request.method !== 'GET' && !hasContentType) {
    if (request.body.mode === 'json') {
      headers['Content-Type'] = 'application/json';
    } else if (request.body.mode === 'form') {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }
  }

  return headers;
}

function buildBody(request: RequestDraft): string | undefined {
  if (request.method === 'GET' || request.body.mode === 'none') {
    return undefined;
  }
  if (request.body.mode === 'form') {
    return request.body.form
      .filter((f) => f.enabled && f.key.length > 0)
      .map((f) => `${encodeURIComponent(f.key)}=${encodeURIComponent(f.value)}`)
      .join('&');
  }
  return request.body.raw;
}

/**
 * Creates a fetch-based HttpRunnerPort with high-precision timing and DomainEventBus telemetry.
 */
export function createHttpRunner(deps: HttpRunnerDeps = {}): HttpRunnerPort {
  const fetchFn = deps.fetchFn ?? globalThis.fetch;
  const nowFn = deps.nowFn ?? (() => performance.now());
  const dateNowFn = deps.dateNowFn ?? (() => Date.now());
  const eventBus = deps.eventBus;

  return {
    async execute(request: RequestDraft, options?: HttpExecuteOptions): Promise<ResponseSnapshot> {
      const finalUrl = buildFinalUrl(request);
      const headers = buildHeaders(request);
      const body = buildBody(request);

      const controller = new AbortController();
      const externalSignal = options?.signal;
      const onExternalAbort = () => controller.abort();

      if (externalSignal) {
        if (externalSignal.aborted) {
          controller.abort();
        } else {
          externalSignal.addEventListener?.('abort', onExternalAbort);
        }
      }

      const timeoutId =
        options?.timeoutMs !== undefined && options.timeoutMs > 0
          ? globalThis.setTimeout(() => controller.abort(), options.timeoutMs)
          : undefined;

      const startedEpochMs = dateNowFn();
      const startedPerf = nowFn();

      eventBus?.emit({
        type: 'http.in_flight',
        requestId: request.id,
        method: request.method,
        url: finalUrl,
        timestampMs: startedEpochMs,
      });

      try {
        const init: RequestInit = {
          method: request.method,
          headers,
          signal: controller.signal,
        };
        if (body !== undefined) {
          init.body = body;
        }

        const response = await fetchFn(finalUrl, init);
        const bodyText = await response.text();
        const completedPerf = nowFn();
        const completedEpochMs = dateNowFn();

        const durationMs = Math.max(0, Number((completedPerf - startedPerf).toFixed(2)));
        const sizeBytes = new TextEncoder().encode(bodyText).byteLength;

        const responseHeaders: KeyValuePair[] = [];
        let headerIdx = 0;
        response.headers.forEach((value, key) => {
          headerIdx += 1;
          responseHeaders.push({
            id: `res-hdr-${headerIdx}`,
            key,
            value,
            enabled: true,
          });
        });

        const snapshot: ResponseSnapshot = {
          id: `res-${completedEpochMs}-${Math.random().toString(36).slice(2, 7)}`,
          requestId: request.id,
          status: response.status,
          statusText: response.statusText,
          ok: response.ok,
          url: response.url || finalUrl,
          headers: responseHeaders,
          bodyText,
          contentType: response.headers.get('content-type'),
          telemetry: {
            durationMs,
            sizeBytes,
            startedAtIso: new Date(startedEpochMs).toISOString(),
            completedAtIso: new Date(completedEpochMs).toISOString(),
          },
        };

        eventBus?.emit({
          type: 'http.completed',
          requestId: request.id,
          status: snapshot.status,
          durationMs: snapshot.telemetry.durationMs,
          sizeBytes: snapshot.telemetry.sizeBytes,
          timestampMs: completedEpochMs,
        });

        return snapshot;
      } catch (err) {
        const isAbort =
          controller.signal.aborted ||
          (err instanceof Error && err.name === 'AbortError');
        const message = err instanceof Error ? err.message : String(err);

        eventBus?.emit({
          type: 'http.failed',
          requestId: request.id,
          message,
          aborted: isAbort,
          timestampMs: dateNowFn(),
        });

        throw err;
      } finally {
        if (timeoutId !== undefined) {
          globalThis.clearTimeout(timeoutId);
        }
        externalSignal?.removeEventListener?.('abort', onExternalAbort);
      }
    },
  };
}

import type {
  CurlCodecPort,
  CurlFormatOptions,
  CurlParseResult,
  HttpMethod,
  KeyValuePair,
  RequestBody,
  RequestDraft,
} from '@reqbit/contracts';

const VALID_METHODS = new Set<HttpMethod>(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

function tokenizeShellArgs(input: string): string[] {
  const normalized = input.replace(/\\\r?\n/g, ' ').trim();
  const tokens: string[] = [];
  let current = '';
  let inToken = false;
  let quote: 'single' | 'double' | null = null;

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i]!;

    if (quote === 'single') {
      if (ch === "'") {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (quote === 'double') {
      if (ch === '\\' && i + 1 < normalized.length) {
        const next = normalized[i + 1]!;
        if (next === '"' || next === '\\' || next === '$' || next === '`') {
          current += next;
          i += 1;
          continue;
        }
      }
      if (ch === '"') {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (/\s/.test(ch)) {
      if (inToken) {
        tokens.push(current);
        current = '';
        inToken = false;
      }
      continue;
    }

    if (ch === "'") {
      quote = 'single';
      inToken = true;
      continue;
    }

    if (ch === '"') {
      quote = 'double';
      inToken = true;
      continue;
    }

    if (ch === '\\' && i + 1 < normalized.length) {
      current += normalized[i + 1]!;
      i += 1;
      inToken = true;
      continue;
    }

    current += ch;
    inToken = true;
  }

  if (inToken) {
    tokens.push(current);
  }

  return tokens;
}

function splitUrlAndQuery(rawUrl: string): {
  baseUrl: string;
  queryParams: KeyValuePair[];
} {
  const qIndex = rawUrl.indexOf('?');
  if (qIndex === -1) {
    return { baseUrl: rawUrl, queryParams: [] };
  }
  const baseUrl = rawUrl.slice(0, qIndex);
  const queryString = rawUrl.slice(qIndex + 1);
  const queryParams: KeyValuePair[] = [];
  if (queryString.length > 0) {
    const pairs = queryString.split('&');
    pairs.forEach((pair, idx) => {
      if (!pair) return;
      const eqIdx = pair.indexOf('=');
      const key = eqIdx === -1 ? decodeURIComponentSafe(pair) : decodeURIComponentSafe(pair.slice(0, eqIdx));
      const value = eqIdx === -1 ? '' : decodeURIComponentSafe(pair.slice(eqIdx + 1));
      queryParams.push({
        id: `qp-${idx + 1}`,
        key,
        value,
        enabled: true,
      });
    });
  }
  return { baseUrl, queryParams };
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
}

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function inferBody(rawData: string[], headers: readonly KeyValuePair[]): RequestBody {
  if (rawData.length === 0) {
    return { mode: 'none', raw: '', form: [] };
  }
  const joined = rawData.join('&');
  const contentType = headers
    .find((h) => h.key.toLowerCase() === 'content-type')
    ?.value.toLowerCase();

  if (contentType?.includes('application/x-www-form-urlencoded')) {
    const form: KeyValuePair[] = joined
      .split('&')
      .filter(Boolean)
      .map((entry, idx) => {
        const eqIdx = entry.indexOf('=');
        return {
          id: `form-${idx + 1}`,
          key: eqIdx === -1 ? decodeURIComponentSafe(entry) : decodeURIComponentSafe(entry.slice(0, eqIdx)),
          value: eqIdx === -1 ? '' : decodeURIComponentSafe(entry.slice(eqIdx + 1)),
          enabled: true,
        };
      });
    return { mode: 'form', raw: joined, form };
  }

  const trimmed = joined.trim();
  const looksJson =
    contentType?.includes('json') ||
    ((trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']')));

  if (looksJson) {
    return { mode: 'json', raw: joined, form: [] };
  }

  return { mode: 'raw', raw: joined, form: [] };
}

/**
 * Creates a bidirectional cURL parser and formatter implementing CurlCodecPort.
 */
export function createCurlCodec(): CurlCodecPort {
  return {
    parse(curlCommand: string): CurlParseResult {
      const tokens = tokenizeShellArgs(curlCommand);
      const warnings: string[] = [];

      let idx = 0;
      if (tokens[0] === 'curl') {
        idx = 1;
      }

      let explicitMethod: HttpMethod | null = null;
      let forceGet = false;
      let rawUrl = '';
      const headers: KeyValuePair[] = [];
      const dataParts: string[] = [];

      while (idx < tokens.length) {
        const token = tokens[idx]!;
        const next = tokens[idx + 1];

        if (token === '-X' || token === '--request') {
          if (next) {
            const upper = next.toUpperCase() as HttpMethod;
            if (VALID_METHODS.has(upper)) {
              explicitMethod = upper;
            } else {
              warnings.push(`Unsupported HTTP method "${next}", defaulting to GET.`);
            }
            idx += 2;
            continue;
          }
          warnings.push(`Flag ${token} missing method argument.`);
          idx += 1;
          continue;
        }

        if (token.startsWith('-X') && token.length > 2) {
          const upper = token.slice(2).toUpperCase() as HttpMethod;
          if (VALID_METHODS.has(upper)) {
            explicitMethod = upper;
          } else {
            warnings.push(`Unsupported HTTP method "${upper}", defaulting to GET.`);
          }
          idx += 1;
          continue;
        }

        if (token === '-H' || token === '--header') {
          if (next) {
            const colonIdx = next.indexOf(':');
            if (colonIdx !== -1) {
              headers.push({
                id: `hdr-${headers.length + 1}`,
                key: next.slice(0, colonIdx).trim(),
                value: next.slice(colonIdx + 1).trim(),
                enabled: true,
              });
            } else {
              warnings.push(`Malformed header "${next}" ignored.`);
            }
            idx += 2;
            continue;
          }
          warnings.push(`Flag ${token} missing header argument.`);
          idx += 1;
          continue;
        }

        if (
          token === '-d' ||
          token === '--data' ||
          token === '--data-raw' ||
          token === '--data-binary' ||
          token === '--data-urlencode'
        ) {
          if (next !== undefined) {
            dataParts.push(next);
            idx += 2;
            continue;
          }
          warnings.push(`Flag ${token} missing data argument.`);
          idx += 1;
          continue;
        }

        if (token === '-G' || token === '--get') {
          forceGet = true;
          idx += 1;
          continue;
        }

        if (token === '--url') {
          if (next) {
            rawUrl = next;
            idx += 2;
            continue;
          }
          idx += 1;
          continue;
        }

        if (token === '-A' || token === '--user-agent') {
          if (next) {
            headers.push({
              id: `hdr-${headers.length + 1}`,
              key: 'User-Agent',
              value: next,
              enabled: true,
            });
            idx += 2;
            continue;
          }
          idx += 1;
          continue;
        }

        if (token === '--compressed' || token === '-s' || token === '--silent' || token === '-L' || token === '--location' || token === '-i' || token === '--include') {
          idx += 1;
          continue;
        }

        if (token.startsWith('-')) {
          warnings.push(`Ignored unsupported flag "${token}".`);
          idx += 1;
          continue;
        }

        if (!rawUrl) {
          rawUrl = token;
        } else {
          warnings.push(`Ignored extra positional argument "${token}".`);
        }
        idx += 1;
      }

      const { baseUrl, queryParams } = splitUrlAndQuery(rawUrl);
      let method: HttpMethod = explicitMethod ?? (dataParts.length > 0 ? 'POST' : 'GET');
      let body: RequestBody;

      if (forceGet) {
        method = 'GET';
        dataParts.forEach((part) => {
          const eqIdx = part.indexOf('=');
          queryParams.push({
            id: `qp-${queryParams.length + 1}`,
            key: eqIdx === -1 ? part : part.slice(0, eqIdx),
            value: eqIdx === -1 ? '' : part.slice(eqIdx + 1),
            enabled: true,
          });
        });
        body = { mode: 'none', raw: '', form: [] };
      } else {
        body = inferBody(dataParts, headers);
      }

      return {
        draft: {
          id: 'curl-imported',
          name: baseUrl || 'Imported cURL Request',
          method,
          url: baseUrl,
          queryParams,
          headers,
          body,
        },
        warnings,
      };
    },

    format(request: RequestDraft, options?: CurlFormatOptions): string {
      const parts: string[] = ['curl'];
      const multiline = options?.multiline ?? false;
      const includeEmptyHeaders = options?.includeEmptyHeaders ?? false;

      if (request.method !== 'GET') {
        parts.push('-X', request.method);
      }

      const enabledParams = request.queryParams.filter((p) => p.enabled && p.key.length > 0);
      let fullUrl = request.url;
      if (enabledParams.length > 0) {
        const qs = enabledParams
          .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
          .join('&');
        fullUrl += (fullUrl.includes('?') ? '&' : '?') + qs;
      }
      parts.push(shellQuote(fullUrl));

      for (const header of request.headers) {
        if (!header.enabled) continue;
        if (!includeEmptyHeaders && header.key.trim().length === 0) continue;
        parts.push('-H', shellQuote(`${header.key}: ${header.value}`));
      }

      if (request.body.mode === 'form') {
        const encoded = request.body.form
          .filter((f) => f.enabled && f.key.length > 0)
          .map((f) => `${encodeURIComponent(f.key)}=${encodeURIComponent(f.value)}`)
          .join('&');
        if (encoded.length > 0) {
          parts.push('--data-raw', shellQuote(encoded));
        }
      } else if (request.body.mode !== 'none' && request.body.raw.length > 0) {
        parts.push('--data-raw', shellQuote(request.body.raw));
      }

      if (!multiline) {
        return parts.join(' ');
      }

      const lines: string[] = [parts[0]!];
      for (let i = 1; i < parts.length; i += 1) {
        const tok = parts[i]!;
        if ((tok === '-X' || tok === '-H' || tok === '--data-raw') && i + 1 < parts.length) {
          lines.push(`  ${tok} ${parts[i + 1]!}`);
          i += 1;
        } else {
          lines.push(`  ${tok}`);
        }
      }
      return lines.join(' \\\n');
    },
  };
}

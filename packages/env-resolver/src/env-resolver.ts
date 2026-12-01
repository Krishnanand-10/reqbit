import type {
  EnvProfile,
  EnvResolutionIssue,
  EnvResolverPort,
  KeyValuePair,
  RequestDraft,
  ResolvedRequestResult,
} from '@reqbit/contracts';

const TOKEN_PATTERN = /\{\{\s*([^{}\s]+)\s*\}\}/g;

function buildVariableMap(profile: EnvProfile | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!profile) {
    return map;
  }
  for (const variable of profile.variables) {
    if (variable.enabled && variable.key.length > 0) {
      map.set(variable.key, variable.value);
    }
  }
  return map;
}

function resolveWithTracking(
  input: string,
  varMap: ReadonlyMap<string, string>,
  location: EnvResolutionIssue['location'],
  issues: EnvResolutionIssue[],
  seenMissing: Set<string>,
  substituted: Set<string>,
): string {
  return input.replace(TOKEN_PATTERN, (fullMatch, token: string) => {
    if (varMap.has(token)) {
      substituted.add(token);
      return varMap.get(token) ?? fullMatch;
    }
    const issueKey = `${location}:${token}`;
    if (!seenMissing.has(issueKey)) {
      seenMissing.add(issueKey);
      issues.push({ token, location, reason: 'missing_variable' });
    }
    return fullMatch;
  });
}

function resolveKeyValueList(
  items: readonly KeyValuePair[],
  varMap: ReadonlyMap<string, string>,
  location: EnvResolutionIssue['location'],
  issues: EnvResolutionIssue[],
  seenMissing: Set<string>,
  substituted: Set<string>,
): readonly KeyValuePair[] {
  return items.map((item) => {
    if (!item.enabled) {
      return { ...item };
    }
    return {
      ...item,
      key: resolveWithTracking(item.key, varMap, location, issues, seenMissing, substituted),
      value: resolveWithTracking(item.value, varMap, location, issues, seenMissing, substituted),
    };
  });
}

/**
 * Creates a pure TypeScript environment variable resolver implementing EnvResolverPort.
 */
export function createEnvResolver(): EnvResolverPort {
  return {
    extractTokens(input: string): readonly string[] {
      const seen = new Set<string>();
      const tokens: string[] = [];
      for (const match of input.matchAll(TOKEN_PATTERN)) {
        const token = match[1];
        if (token && !seen.has(token)) {
          seen.add(token);
          tokens.push(token);
        }
      }
      return tokens;
    },

    resolveString(input: string, profile: EnvProfile | null): string {
      const varMap = buildVariableMap(profile);
      return input.replace(TOKEN_PATTERN, (fullMatch, token: string) =>
        varMap.has(token) ? (varMap.get(token) ?? fullMatch) : fullMatch,
      );
    },

    resolveRequest(request: RequestDraft, profile: EnvProfile | null): ResolvedRequestResult {
      const varMap = buildVariableMap(profile);
      const unresolvedTokens: EnvResolutionIssue[] = [];
      const seenMissing = new Set<string>();
      const substituted = new Set<string>();

      const resolvedUrl = resolveWithTracking(
        request.url,
        varMap,
        'url',
        unresolvedTokens,
        seenMissing,
        substituted,
      );
      const resolvedParams = resolveKeyValueList(
        request.queryParams,
        varMap,
        'queryParams',
        unresolvedTokens,
        seenMissing,
        substituted,
      );
      const resolvedHeaders = resolveKeyValueList(
        request.headers,
        varMap,
        'headers',
        unresolvedTokens,
        seenMissing,
        substituted,
      );
      const resolvedRaw = resolveWithTracking(
        request.body.raw,
        varMap,
        'body',
        unresolvedTokens,
        seenMissing,
        substituted,
      );
      const resolvedForm = resolveKeyValueList(
        request.body.form,
        varMap,
        'body',
        unresolvedTokens,
        seenMissing,
        substituted,
      );

      return {
        resolved: {
          ...request,
          url: resolvedUrl,
          queryParams: resolvedParams,
          headers: resolvedHeaders,
          body: {
            ...request.body,
            raw: resolvedRaw,
            form: resolvedForm,
          },
        },
        unresolvedTokens,
        substitutedKeys: Array.from(substituted),
      };
    },
  };
}

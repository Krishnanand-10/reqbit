import type { RequestDraft } from './http.js';

export interface EnvVariable {
  readonly id: string;
  readonly key: string;
  readonly value: string;
  readonly enabled: boolean;
  readonly secret?: boolean;
}

export interface EnvProfile {
  readonly id: string;
  readonly name: string;
  readonly variables: readonly EnvVariable[];
}

export interface EnvResolutionIssue {
  readonly token: string;
  readonly location: 'url' | 'queryParams' | 'headers' | 'body';
  readonly reason: 'missing_variable';
}

export interface ResolvedRequestResult {
  readonly resolved: RequestDraft;
  readonly unresolvedTokens: readonly EnvResolutionIssue[];
  readonly substitutedKeys: readonly string[];
}

export interface EnvResolverPort {
  extractTokens(input: string): readonly string[];
  resolveString(input: string, profile: EnvProfile | null): string;
  resolveRequest(request: RequestDraft, profile: EnvProfile | null): ResolvedRequestResult;
}

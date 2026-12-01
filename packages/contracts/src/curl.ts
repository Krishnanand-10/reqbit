import type { RequestDraft } from './http.js';

export interface CurlParseResult {
  readonly draft: RequestDraft;
  readonly warnings: readonly string[];
}

export interface CurlFormatOptions {
  readonly multiline?: boolean;
  readonly includeEmptyHeaders?: boolean;
}

export interface CurlCodecPort {
  parse(curlCommand: string): CurlParseResult;
  format(request: RequestDraft, options?: CurlFormatOptions): string;
}

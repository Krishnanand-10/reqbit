import type {
  DiffEnginePort,
  DiffLine,
  HeaderDiffEntry,
  KeyValuePair,
  ResponseDiffSnapshot,
  ResponseSnapshot,
} from '@reqbit/contracts';

function sortJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonValue);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortJsonValue((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

function tryCanonicalJson(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    const parsed: unknown = JSON.parse(trimmed);
    return JSON.stringify(sortJsonValue(parsed), null, 2);
  } catch {
    return null;
  }
}

function diffHeaders(
  leftHeaders: readonly KeyValuePair[],
  rightHeaders: readonly KeyValuePair[],
): HeaderDiffEntry[] {
  const leftMap = new Map<string, string>();
  const rightMap = new Map<string, string>();

  for (const h of leftHeaders) {
    if (h.enabled) leftMap.set(h.key.toLowerCase(), h.value);
  }
  for (const h of rightHeaders) {
    if (h.enabled) rightMap.set(h.key.toLowerCase(), h.value);
  }

  const allKeys = Array.from(new Set([...leftMap.keys(), ...rightMap.keys()])).sort();
  return allKeys.map((key) => {
    const lv = leftMap.get(key) ?? null;
    const rv = rightMap.get(key) ?? null;
    if (lv === null && rv !== null) {
      return { key, kind: 'added', leftValue: null, rightValue: rv };
    }
    if (lv !== null && rv === null) {
      return { key, kind: 'removed', leftValue: lv, rightValue: null };
    }
    if (lv !== rv) {
      return { key, kind: 'modified', leftValue: lv, rightValue: rv };
    }
    return { key, kind: 'unchanged', leftValue: lv, rightValue: rv };
  });
}

function diffLines(leftText: string, rightText: string): DiffLine[] {
  const left = leftText.length === 0 ? [] : leftText.split(/\r?\n/);
  const right = rightText.length === 0 ? [] : rightText.split(/\r?\n/);
  const m = left.length;
  const n = right.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (left[i] === right[j]) {
        dp[i]![j] = 1 + dp[i + 1]![j + 1]!;
      } else {
        dp[i]![j] = Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let lineLeft = 1;
  let lineRight = 1;

  while (i < m && j < n) {
    if (left[i] === right[j]) {
      result.push({
        kind: 'unchanged',
        lineNumberLeft: lineLeft,
        lineNumberRight: lineRight,
        content: left[i]!,
      });
      i += 1;
      j += 1;
      lineLeft += 1;
      lineRight += 1;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      result.push({
        kind: 'removed',
        lineNumberLeft: lineLeft,
        lineNumberRight: null,
        content: left[i]!,
      });
      i += 1;
      lineLeft += 1;
    } else {
      result.push({
        kind: 'added',
        lineNumberLeft: null,
        lineNumberRight: lineRight,
        content: right[j]!,
      });
      j += 1;
      lineRight += 1;
    }
  }

  while (i < m) {
    result.push({
      kind: 'removed',
      lineNumberLeft: lineLeft,
      lineNumberRight: null,
      content: left[i]!,
    });
    i += 1;
    lineLeft += 1;
  }

  while (j < n) {
    result.push({
      kind: 'added',
      lineNumberLeft: null,
      lineNumberRight: lineRight,
      content: right[j]!,
    });
    j += 1;
    lineRight += 1;
  }

  return result;
}

/**
 * Creates a pure TypeScript response diffing engine implementing DiffEnginePort.
 */
export function createDiffEngine(): DiffEnginePort {
  return {
    diff(left: ResponseSnapshot, right: ResponseSnapshot): ResponseDiffSnapshot {
      const leftJson = tryCanonicalJson(left.bodyText);
      const rightJson = tryCanonicalJson(right.bodyText);
      const isJsonStructured = leftJson !== null && rightJson !== null;

      const bodyLines = diffLines(
        isJsonStructured ? leftJson : left.bodyText,
        isJsonStructured ? rightJson : right.bodyText,
      );

      let addedLines = 0;
      let removedLines = 0;
      let unchangedLines = 0;

      for (const line of bodyLines) {
        if (line.kind === 'added') addedLines += 1;
        else if (line.kind === 'removed') removedLines += 1;
        else unchangedLines += 1;
      }

      return {
        leftId: left.id,
        rightId: right.id,
        isJsonStructured,
        summary: {
          statusLeft: left.status,
          statusRight: right.status,
          durationDeltaMs: Number(
            (right.telemetry.durationMs - left.telemetry.durationMs).toFixed(2),
          ),
          sizeDeltaBytes: right.telemetry.sizeBytes - left.telemetry.sizeBytes,
          addedLines,
          removedLines,
          unchangedLines,
        },
        headerDiffs: diffHeaders(left.headers, right.headers),
        bodyLines,
      };
    },
  };
}

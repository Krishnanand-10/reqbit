# Design: `diff-engine`

- Recursive `sortJsonValue` canonicalizes JSON objects so key-order noise does not pollute structural diffs.
- Standard DP Longest Common Subsequence (LCS) over split lines produces deterministic `unchanged` / `removed` / `added` entries with 1-based line numbers.
- Zero DOM, React, or cross-module imports.

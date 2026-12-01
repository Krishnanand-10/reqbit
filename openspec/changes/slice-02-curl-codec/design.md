# Design: `curl-codec`

- Hand-written finite-state shell argument tokenizer (handles `\\\n`, single quotes, double quotes with escapes, and unquoted tokens) with zero external parser dependencies.
- Query parameters are extracted using `URLSearchParams` / string splitting so `{{env}}` tokens in URLs are never mangled by strict `new URL()` validation.
- Zero DOM, React, or cross-module imports.

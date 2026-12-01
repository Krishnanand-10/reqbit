# Spec: `curl-codec`

## ADDED Requirements

### Requirement: cURL Command Parsing
The codec MUST parse `curl` commands including `-X`/`--request`, `-H`/`--header`, `-d`/`--data`/`--data-raw`/`--data-binary`, `-G`/`--get`, `--url`, single/double-quoted strings, and multiline `\` continuations into a `RequestDraft`, recording warnings for unsupported flags.

#### Scenario: Parse POST cURL with headers and JSON body
- **WHEN** `parse("curl -X POST 'https://api.example.com/items?env=dev' -H 'Content-Type: application/json' -d '{\"ok\":true}'")` is called
- **THEN** it returns a `POST` `RequestDraft` with base URL `https://api.example.com/items`, query param `env=dev`, `Content-Type` header, and `json` body

### Requirement: cURL Command Formatting
The codec MUST format a `RequestDraft` into a POSIX-safe `curl` command with enabled query params, enabled headers, and body (`json`, `raw`, or `form`), supporting single-line and multiline output.

#### Scenario: Format RequestDraft to multiline cURL
- **WHEN** `format(draft, { multiline: true })` is called on a `POST` request with headers and body
- **THEN** it outputs a valid multiline `curl` command with `'\\''`-safe quoting

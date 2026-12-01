# Spec: `env-resolver`

## ADDED Requirements

### Requirement: Token Extraction
The resolver MUST extract unique `{{var}}` token names from an input string in order of first appearance, trimming optional inner whitespace, and ignoring empty braces (`{{}}`).

#### Scenario: Extract unique tokens with whitespace
- **WHEN** `extractTokens("{{baseUrl}}/{{ id }}/{{baseUrl}}/{{}}")` is called
- **THEN** it returns `['baseUrl', 'id']`

### Requirement: String Interpolation
The resolver MUST replace `{{var}}` tokens with matching enabled variable values from the active `EnvProfile`, leaving disabled or missing tokens untouched.

#### Scenario: Interpolate enabled variables and preserve missing ones
- **WHEN** `resolveString("{{baseUrl}}/{{missing}}", profile)` is called where `baseUrl` is enabled
- **THEN** `{{baseUrl}}` is replaced and `{{missing}}` remains intact

### Requirement: Immutable Request Resolution
The resolver MUST return a new `RequestDraft` with `url`, `queryParams`, `headers`, and `body` interpolated, plus `unresolvedTokens` and `substitutedKeys`, without mutating the input `RequestDraft`.

#### Scenario: Resolve RequestDraft immutably
- **WHEN** `resolveRequest(draft, profile)` is called with an enabled profile
- **THEN** it returns a new resolved `RequestDraft`, lists missing tokens with their locations, and leaves the original `draft` unchanged

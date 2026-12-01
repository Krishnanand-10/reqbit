.PHONY: verify typecheck lint test build

verify: typecheck lint test build
	@echo "✅ make verify passed: typecheck, lint/boundaries, tests, and build all succeeded."

typecheck:
	pnpm typecheck

lint:
	pnpm lint

test:
	pnpm test

build:
	pnpm build

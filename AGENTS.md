# Notes for AI agents

- Public repo: never commit private engine code, credentials, `node_modules/`, private assets in `public/`, or render output.
- Never change existing riddles, metadata, answers or slot math. Keep parity for all authored posts and fail closed for unwritten posts.
- Bachke Dikhao is dry-only: no publish workflow, upload code, or social credentials.
- Workflows using secrets run only on `schedule` or `workflow_dispatch`. Keep private packages pinned in `versions.json`.
- Never push to `main`; open a PR. Do not merge before the style is merged and golden parity passes.
- Checks: `npm ci && npm run private && npm run check && ./scripts/golden.sh`.

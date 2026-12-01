# Soliloquio

Offline-first, single-device teleprompter for iPhone, Safari and gamepad. Keep the UI minimal and all user-facing copy in English. See the [product contract](docs/product.md) and [development guide](README.md#development).

## Product and local data

- No backend, accounts, sync, tracking or analytics. Scripts and global settings stay in IndexedDB. Reading, editing and startup work offline.
- No per-script settings or reading position, trash, history, or reading-line indicator. Keep import directly accessible and the countdown global, off by default.
- On iOS, open the native file picker directly from the user's tap. Keep keyboard and touch access, visible focus and 44 by 44 px targets. The reader must work when a browser API is unavailable.
- Validate imports and old stored values. Use Dexie migrations for schema changes; never clear user data as a migration. Keep backup restore and confirmed factory reset atomic.
- Await successful writes before a destructive action or reload. Updates stay automatic with a manual fallback and must not interrupt reading or discard pending edits.
- Keep strict TypeScript, small pure domain functions and browser effects at service boundaries. Use CSS Modules, existing tokens and native icons.

## Verification and publication

- Run `npm ci` from the committed lockfile with lifecycle scripts disabled. Dependency changes need approval, an exact version and a reviewed lockfile diff.
- Check the scope with `git diff --check`. Use the README's local checks, and confirm CI for the exact pushed commit. Do not claim physical iPhone, Safari or gamepad testing unless it happened.
- A push to `main` publishes a container image only after CI. Deploy to production only when explicitly requested, with `./scripts/deploy-shaolin.sh` and a green `sha-<full-commit>` image.
- On shaolin, touch only the `soliloquio` service. Verify health, app, manifest and the pinned image; use the documented rollback if checks fail.
- Preserve unrelated changes and keep private host details, credentials, local notes and artifacts out of Git. No force pushes or commit trailers.

# AGENTS.md

mrt-viewer: see README.md.

## Commits and pull requests

- Conventional Commits: `type(scope): subject`, English, imperative, no trailing period, first line max 72 characters. The scope is optional.
- Types: `feat` (new capability), `fix` (bug, security, runtime dependency update), `docs`, `refactor`, `perf`, `test`, `build` (toolchain, dev dependencies), `ci` (workflows, Renovate config), `style`, `revert`. Avoid `chore`; use it only if no other type fits.
- Breaking change: `!` after the type or scope, e.g. `feat(api)!: drop v1`.
- The PR title becomes the squash commit on `main`, so it follows the same format.
- PR description: compact, 2-6 lines or bullets with what and why and how it was verified. No filler sections.

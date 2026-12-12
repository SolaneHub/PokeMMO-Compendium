# 🔄 Workflow and Versioning

This document describes the Issue labeling standard, commit conventions, and SemVer release flow for **PokéMMO Compendium**.

## 🏷️ Issue Labels

Labels classify GitHub Issues:

- **Type**: `Type: Bug`, `Type: Feature`, `Type: Docs`, `Type: Refactor`, `Type: Test`, `Type: Chore`, `Type: UX/UI`, `Type: Performance`, `Type: Security`
- **Status**: `Status: Triage`, `Status: In Progress`, `Status: Blocked`, `Status: On Hold`, `Status: Duplicate`, `Status: Wontfix`
- **Priority**: `Priority: Critical`, `Priority: High`, `Priority: Medium`, `Priority: Low`

## ✍️ Commit Convention

All commits follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat(<scope>): ...`
- `fix(<scope>): ...`
- `refactor(<scope>): ...`
- `test(<scope>): ...`
- `docs(<scope>): ...`
- `chore(<scope>): ...`

## 🔢 Versioning & Release Process (SemVer)

The project follows [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`):

1. Run `pnpm run validate` (or `pnpm run pre-release` before production releases, which includes `check:bundle` and the 3-engine `test:e2e:matrix`).
2. Update `package.json` `version` and add the matching section to `CHANGELOG.md`.
3. Commit with `chore(release): bump version to X.Y.Z and prepare vX.Y.Z release notes`.
4. Tag (`git tag -a vX.Y.Z -m "Release vX.Y.Z"`) and push to `origin/main` (branch and tag): `.github/workflows/release.yml` verifies `pnpm run validate`, extracts the `CHANGELOG.md` section, and publishes the GitHub Release automatically.
5. CI (`.github/workflows/ci.yml`) runs a fail-fast `fast-gate` job on `push` / `pull_request` to `main` before running `test` and `e2e` jobs.
6. Production deployment to GitHub Pages runs automatically on push to `main` via `.github/workflows/deploy.yml`.

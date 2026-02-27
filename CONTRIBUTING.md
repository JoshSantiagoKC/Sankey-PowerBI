# Contributing

Thanks for helping improve this visual.

## How to contribute

1. Open an issue describing the problem or proposal.
2. Fork the repository and create a feature branch.
3. Make focused changes with clear commit messages.
4. Run local checks:
   - `npm run lint`
   - `npx tsc -p .`
5. Open a pull request linked to the issue.

## Pull request expectations

- Keep changes scoped and easy to review.
- Add or update documentation when behavior changes.
- Preserve compatibility with Power BI API version in `pbiviz.json`.
- Avoid unrelated refactors in the same PR.

## Reporting bugs

Please include:

- expected vs actual behavior
- steps to reproduce
- sample data shape (`Source`, `Target`, `Value`)
- screenshots if visual output is incorrect
- environment details (OS, Node version, Power BI Desktop version)

## Code of conduct

By participating, you agree to follow [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).

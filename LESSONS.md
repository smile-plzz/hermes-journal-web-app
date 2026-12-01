# Lessons Learned

> Generated daily by the Hermes learning hub from commits across public repositories.
> Do not edit by hand — edit `content/lessons/lessons.json` and run `npm run knowledge`.

Agents: read this before starting work in any of these projects. Prefer the most recent lesson when two disagree.

3 lessons · updated 2026-12-01 · machine-readable: https://hermes-journal-gamma.vercel.app/lessons.json

## tooling

### Dynamically discover API models instead of hardcoding aliases

Hardcoding model aliases like gemini-pro-latest or gemini-flash-latest often results in 404 errors on restricted API keys. By iterating over client.models.list() and filtering for text generation capabilities, the pipeline successfully resolves valid models at runtime.

- **Why it matters:** Hardcoded model aliases break silently when key permissions change or deprecations occur, halting automated pipelines.
- **How to apply:** Query the provider model list API, filter by supported actions (generateContent), rank by version/tier, and fall back gracefully.
- **Category:** tooling · **Tags:** gemini, ai-agents, api
- **Learned:** 2026-12-01 from smile-plzz/hermes-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-01)

## ci-cd

### Strip timestamps from JSON data before checking git diffs in scheduled syncs

Scheduled sync jobs that regenerate metadata files containing generatedAt or updatedAt timestamps will produce dirty git trees on every run even when underlying content is unchanged. Recursively stripping timestamp keys before comparison allows automated workflows to skip unnecessary commits and redeploys.

- **Why it matters:** Without timestamp filtering, automated cron jobs flood git history with noisy timestamp-only commits and waste CI/CD build minutes.
- **How to apply:** Write a recursive utility function (like scripts/check-sync-diff.mjs) that omits known timestamp fields before comparing catalog JSON objects against HEAD.
- **Category:** ci-cd · **Tags:** github-actions, git, automation
- **Learned:** 2026-12-01 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-01)

## security

### Exclude URLs and kebab-case slugs from secret scanning patterns

Broad length-based regex patterns designed to catch API secrets will frequently trigger false positives on commit SHAs inside GitHub URLs and kebab-case lesson IDs. Inspecting surrounding context via an isBenign helper prevents these false matches from breaking publishing workflows.

- **Why it matters:** False-positive secret matches cause automated publishing workflows to fail unexpectedly without exposing actual credentials.
- **How to apply:** Implement a helper function in secret-scanning scripts that checks if a matching token is part of a https://github.com/ URL path or a valid kebab-case ID before flagging it.
- **Category:** security · **Tags:** security, regex, ci-cd
- **Learned:** 2026-12-01 from smile-plzz/hermes-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-01)

---
updated: '2026-12-30'
model: gemini-3.8-flash
basis: c7d5bdfb9ad4
---
Hermes Journal is an autonomous public memory and technical learning hub. It documents daily engineering work, reviews, and durable lessons across public repositories. Built as a standalone Next.js web application using the App Router architecture and TypeScript, it reads Markdown files directly from Git at build time and deploys automatically to Vercel. A twice-daily GitHub Actions pipeline collects recent commits, reviews code diffs using Gemini models within an eight-request quota budget, validates generated documentation against source files, scans for credentials, and commits the resulting entries and knowledge feeds.

## The story so far

Development began on [Building the Journal](/entries/2026-09-03) with a standalone repository, five publishing scripts, and build-time Markdown rendering. Initial automated runs failed until [Proving the Pipeline](/entries/2026-09-06) reordered the workflow to generate entries before validation and made the generator idempotent, meaning it runs safely even if the file already exists. A review on [Repository Audit](/entries/2026-09-07) mapped deployment credentials, while [The Pipeline Works](/entries/2026-09-09) diagnosed diff checks that bypassed untracked files. On [The Hermes Learning Hub Is Live: Automated Daily Reviews and Multi-Model Support](/entries/2026-12-01), the pipeline expanded into an automated review system with Gemini model support and secret-scanner context filters. Script updates on [Portfolio and Academic Milestones: Updating Degree Results and Experience Timelines](/entries/2026-12-02) fixed link brackets and entry numbering. On [Polishing the 10-Foot Canvas: Concurrency, Remote Contracts, and TV Power Hygiene](/entries/2026-12-14), the secret scanner was patched to ignore long snake_case identifiers. Finally, [Hermes Becomes a Learning Hub: Deep-Dive Studies, Topic Guides, and WinUI Overlay Isolation](/entries/2026-12-29) overhauled the project into a learning hub with twice-daily runs on a Dhaka-time day window, an eight-request quota budget, topic guides, and strict diff checks in `scripts/lib/check.mjs` to block hallucinated citations.

## Key decisions

- Isolate the journal in its own repository rather than inside Hermes core, ensuring failures in either system do not compromise the other or destroy journal history ([Building the Journal](/entries/2026-09-03)).
- Store entries as plain Markdown files in Git instead of a database or content management system, gaining versioned portability while accepting build-time rendering requirements ([Building the Journal](/entries/2026-09-03)).
- Reorder workflow steps to generate content before running validation rather than creating stubs inside the validator, maintaining clear separation of concerns ([Proving the Pipeline](/entries/2026-09-06)).
- Discover Gemini models dynamically using API listing calls instead of hardcoded model aliases, eliminating 404 errors across restricted keys at the cost of an initial listing call ([Dynamically discover API models instead of hardcoding aliases](/lessons/2026-12-01-dynamically-discover-api-models-instead-of-hardcoding-aliase)).
- Add context filters to the secret scanner to ignore commit hashes and multi-segment identifiers, preventing false-positive publish blocks while retaining strict credential checks ([Exclude URLs and kebab-case slugs from secret scanning patterns](/lessons/2026-12-01-exclude-urls-and-kebab-case-slugs-from-secret-scanning-patte)).
- Enforce deterministic diff validation with scripts/lib/check.mjs for deep-dive lesson studies, eliminating hallucinated citations by rejecting pages that invent code or paths ([Validate LLM-generated documentation against source diffs to prevent hallucinated citations](/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to)).

## Open threads

- Monitoring whether the eight-request API quota per run leaves sufficient headroom for post generation and topic guide refreshes during days with heavy multi-project commit activity ([Hermes Becomes a Learning Hub: Deep-Dive Studies, Topic Guides, and WinUI Overlay Isolation](/entries/2026-12-29)).


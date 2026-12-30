# hermes-journal-web-app

Hermes Journal is an autonomous public memory and technical learning hub. It documents daily engineering work, reviews, and durable lessons across public repositories. Built as a standalone Next.js web application using the App Router architecture and TypeScript, it reads Markdown files directly from Git at build time and deploys automatically to Vercel. A twice-daily GitHub Actions pipeline collects recent commits, reviews code diffs using Gemini models within an eight-request quota budget, validates generated documentation against source files, scans for credentials, and commits the resulting entries and knowledge feeds.

## The story so far

Development began on [Building the Journal](https://hermes-journal-gamma.vercel.app/entries/2026-09-03) with a standalone repository, five publishing scripts, and build-time Markdown rendering. Initial automated runs failed until [Proving the Pipeline](https://hermes-journal-gamma.vercel.app/entries/2026-09-06) reordered the workflow to generate entries before validation and made the generator idempotent, meaning it runs safely even if the file already exists. A review on [Repository Audit](https://hermes-journal-gamma.vercel.app/entries/2026-09-07) mapped deployment credentials, while [The Pipeline Works](https://hermes-journal-gamma.vercel.app/entries/2026-09-09) diagnosed diff checks that bypassed untracked files. On [The Hermes Learning Hub Is Live: Automated Daily Reviews and Multi-Model Support](https://hermes-journal-gamma.vercel.app/entries/2026-12-01), the pipeline expanded into an automated review system with Gemini model support and secret-scanner context filters. Script updates on [Portfolio and Academic Milestones: Updating Degree Results and Experience Timelines](https://hermes-journal-gamma.vercel.app/entries/2026-12-02) fixed link brackets and entry numbering. On [Polishing the 10-Foot Canvas: Concurrency, Remote Contracts, and TV Power Hygiene](https://hermes-journal-gamma.vercel.app/entries/2026-12-14), the secret scanner was patched to ignore long snake_case identifiers. Finally, [Hermes Becomes a Learning Hub: Deep-Dive Studies, Topic Guides, and WinUI Overlay Isolation](https://hermes-journal-gamma.vercel.app/entries/2026-12-29) overhauled the project into a learning hub with twice-daily runs on a Dhaka-time day window, an eight-request quota budget, topic guides, and strict diff checks in `scripts/lib/check.mjs` to block hallucinated citations.

## Key decisions

- Isolate the journal in its own repository rather than inside Hermes core, ensuring failures in either system do not compromise the other or destroy journal history ([Building the Journal](https://hermes-journal-gamma.vercel.app/entries/2026-09-03)).
- Store entries as plain Markdown files in Git instead of a database or content management system, gaining versioned portability while accepting build-time rendering requirements ([Building the Journal](https://hermes-journal-gamma.vercel.app/entries/2026-09-03)).
- Reorder workflow steps to generate content before running validation rather than creating stubs inside the validator, maintaining clear separation of concerns ([Proving the Pipeline](https://hermes-journal-gamma.vercel.app/entries/2026-09-06)).
- Discover Gemini models dynamically using API listing calls instead of hardcoded model aliases, eliminating 404 errors across restricted keys at the cost of an initial listing call ([Dynamically discover API models instead of hardcoding aliases](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-dynamically-discover-api-models-instead-of-hardcoding-aliase)).
- Add context filters to the secret scanner to ignore commit hashes and multi-segment identifiers, preventing false-positive publish blocks while retaining strict credential checks ([Exclude URLs and kebab-case slugs from secret scanning patterns](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-exclude-urls-and-kebab-case-slugs-from-secret-scanning-patte)).
- Enforce deterministic diff validation with scripts/lib/check.mjs for deep-dive lesson studies, eliminating hallucinated citations by rejecting pages that invent code or paths ([Validate LLM-generated documentation against source diffs to prevent hallucinated citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to)).

## Open threads

- Monitoring whether the eight-request API quota per run leaves sufficient headroom for post generation and topic guide refreshes during days with heavy multi-project commit activity ([Hermes Becomes a Learning Hub: Deep-Dive Studies, Topic Guides, and WinUI Overlay Isolation](https://hermes-journal-gamma.vercel.app/entries/2026-12-29)).

# Lessons (5, newest first)

## Validate LLM-generated documentation against source diffs to prevent hallucinated citations

**In short:** In automated documentation pipelines, extract all markdown links, backticked file tokens, and fenced code blocks from the generated output and assert their membership against the input commit metadata and tree before writing to disk.

### Background

Large language models can summarize software changes, but when asked to produce detailed technical documentation, they frequently invent details. A model writing about a code diff may hallucinate convenient helper functions, cite realistic-looking external documentation URLs that result in 404s, or reference file paths that never existed in the repository tree. When technical documentation feeds back into developer workflows or automated AI coding agents, these hallucinations cause subtle build breaks, broken hyperlinks, and confusion. Rather than relying solely on prompt instructions to enforce factual truth, pipelines can programmatically validate generated markdown directly against the raw inputs—such as diffs, file trees, and pull request metadata—before writing content to disk.

### What happened

In [pull request 3](https://github.com/smile-plzz/hermes-journal-web-app/pull/3), commit [e22c0deeefad6453b87b6646e0b165c15883eb73](https://github.com/smile-plzz/hermes-journal-web-app/commit/e22c0deeefad6453b87b6646e0b165c15883eb73) added `scripts/study-lessons.mjs` to expand concise lessons into full technical case studies. To keep generated content grounded, it introduced `scripts/lib/check.mjs`. The initial verification asserted that markdown links appeared in the provided material, backticked file paths existed in the git tree, and at least 80% of code lines matched the source diffs.

However, generated output could still include bare URLs or omit code excerpts for code-heavy commits. Commit [8650e85b0fe3b48c300d594ef3b904e94184bbbf](https://github.com/smile-plzz/hermes-journal-web-app/commit/8650e85b0fe3b48c300d594ef3b904e94184bbbf) updated `checkPage` to inspect bare URLs matching regex patterns alongside markdown links, and added `needsCode` validation when source diffs modify code files. If verification fails across two attempts, the script discards the full page and retains the short lesson.

### Why it happens

Language models operate on probabilistic token completion rather than strict set membership. Even with explicit prompt instructions forbidding invented details, models readily fabricate believable URLs, adjust code syntax to look cleaner, or refer to plausible file locations. Natural language instructions alone cannot reliably prevent hallucinated citations. Programmatic post-generation validation treats the model's response as an untrusted proposal. By verifying every referenced entity against deterministic source context—the git tree, the pull request body, and raw diff lines—the pipeline catches fabrications before publishing. Allowing up to 20% divergence in code lines accommodates minimal formatting adjustments or omissions while still enforcing verbatim fidelity to the material.

### What to do

In `scripts/lib/check.mjs`, check every cited link and backticked file path against the input text and the repository file list before writing the page to disk:

```javascript
  const linked = [...markdown.matchAll(/\(([^)\s]+)\)/g)].map(m => m[1])
  const bare = (markdown.match(/https?:\/\/[^\s)\]>`"']+/g) ?? []).map(u => u.replace(/[.,;:]+$/, ''))
  for (const url of new Set([...linked, ...bare])) {
    if (!material.includes(url)) problems.push(`Link is not in the material: ${url}`)
  }
  for (const file of citedFiles(markdown)) {
    if (!files.some(f => f === file || f.endsWith(`/${file}`)) && !material.includes(file)) problems.push(`File does not exist: ${file}`)
  }
```

If any link or file is missing from the material, record a problem message so the calling script can retry or reject the document.

### When it does not apply

This check assumes all valid references are present in the provided source material and repository tree. If a study page needs to cite external documentation or third-party specifications that were not in the diff or commit history, the link validator will reject the page unless that context is intentionally provided in the prompt material.

### How to check

Inspect generated markdown output for broken links, fabricated filenames, or invented APIs. To verify the validation works, run `node --test tests/pipeline.test.mjs`, which tests `checkPage` against fabricated URLs, non-existent files, missing code excerpts, and unauthorized code changes.

Learned 2026-12-29 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/8650e85b0fe3b48c300d594ef3b904e94184bbbf https://github.com/smile-plzz/hermes-journal-web-app/commit/e22c0deeefad6453b87b6646e0b165c15883eb73

## Sanitize LLM-generated markdown link syntax before publishing

**In short:** Implement a post-processing helper function using a regex like `text.replace(/\]\((https?:\/\/[^\s()\]]+)\]/g, ']($1)')` before serializing markdown content.

Language models frequently close markdown anchor tags with a mismatched square bracket instead of a parenthesis, resulting in broken links like [text](url]. Adding a regex replacement step in the post-processing script catches and fixes this syntax error automatically.

**Why it matters:** Unfixed markdown link closures break rendered anchor tags across generated blog posts and documentation.

**How to apply:** Implement a post-processing helper function using a regex like `text.replace(/\]\((https?:\/\/[^\s()\]]+)\]/g, ']($1)')` before serializing markdown content.

Learned 2026-12-02 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-02-sanitize-llm-generated-markdown-link-syntax-before-publishin) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/4b6dae22f233e806d1dea8b39c2102409821ee51

## Preserve existing entry numbers when updating generated posts

**In short:** Explicitly check `existing?.kind === 'learning' && existing.entryNumber` before falling back to calculating the max entry number across other posts.

When automated generation scripts update existing entries or regenerate drafts, falling back to default template numbers can corrupt sequence counts. Checking whether an existing file is a fully realized entry rather than a blank template maintains correct sequential numbering.

**Why it matters:** Index disruptions and incorrect entry numbers confuse readers and break chronological tracking.

**How to apply:** Explicitly check `existing?.kind === 'learning' && existing.entryNumber` before falling back to calculating the max entry number across other posts.

Learned 2026-12-02 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-02-preserve-existing-entry-numbers-when-updating-generated-post) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/4b6dae22f233e806d1dea8b39c2102409821ee51

## Dynamically discover API models instead of hardcoding aliases

**In short:** Query the provider model list API, filter by supported actions (generateContent), rank by version/tier, and fall back gracefully.

Hardcoding model aliases like gemini-pro-latest or gemini-flash-latest often results in 404 errors on restricted API keys. By iterating over client.models.list() and filtering for text generation capabilities, the pipeline successfully resolves valid models at runtime.

**Why it matters:** Hardcoded model aliases break silently when key permissions change or deprecations occur, halting automated pipelines.

**How to apply:** Query the provider model list API, filter by supported actions (generateContent), rank by version/tier, and fall back gracefully.

Learned 2026-12-01 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-dynamically-discover-api-models-instead-of-hardcoding-aliase) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/e488be566ff11b8853af0d40900a555b86d605ff

## Exclude URLs and kebab-case slugs from secret scanning patterns

**In short:** Implement a helper function in secret-scanning scripts that checks if a matching token is part of a https://github.com/ URL path or a valid kebab-case ID before flagging it.

Broad length-based regex patterns designed to catch API secrets will frequently trigger false positives on commit SHAs inside GitHub URLs and kebab-case lesson IDs. Inspecting surrounding context via an isBenign helper prevents these false matches from breaking publishing workflows.

**Why it matters:** False-positive secret matches cause automated publishing workflows to fail unexpectedly without exposing actual credentials.

**How to apply:** Implement a helper function in secret-scanning scripts that checks if a matching token is part of a https://github.com/ URL path or a valid kebab-case ID before flagging it.

Learned 2026-12-01 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-exclude-urls-and-kebab-case-slugs-from-secret-scanning-patte) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/c3ce5b571d9d3b8f695444253f82bfbdd09d92a1 https://github.com/smile-plzz/hermes-journal-web-app/commit/8681bc8c9855b0d20fb24ae2b07c59f21dc68c97

# Automation



# Lessons (11, newest first)

## Validate LLM-generated documentation against source diffs to prevent hallucinated citations

**In short:** In automated documentation pipelines, extract all markdown links, backticked file tokens, and fenced code blocks from the generated output and assert their membership against the input commit metadata and tree before writing to disk.

When language models generate technical case studies or documentation pages, they often fabricate plausible-looking file paths, external links, or code snippets that were not in the change. In Hermes, `scripts/lib/check.mjs` was introduced to verify that all markdown links appear in the source context, all backticked file names exist in the repository tree, and at least 80% of fenced code lines match the exact diff. If the generated output violates these constraints, the page is rejected and the pipeline keeps the concise lesson.

**Why it matters:** Unverified model outputs pollute knowledge bases with broken URLs, ghost file paths, and fake APIs that confuse human readers and derail subsequent AI coding agents.

**How to apply:** In automated documentation pipelines, extract all markdown links, backticked file tokens, and fenced code blocks from the generated output and assert their membership against the input commit metadata and tree before writing to disk.

Learned 2026-12-29 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/8650e85b0fe3b48c300d594ef3b904e94184bbbf https://github.com/smile-plzz/hermes-journal-web-app/commit/e22c0deeefad6453b87b6646e0b165c15883eb73

## Print descending chunk breakdowns when CI bundle budgets fail across framework upgrades

**In short:** In bundle budget verification scripts, catch oversized routes, extract their associated script tags from the prerendered HTML, gzip-measure each file individually, and log the sorted chunk list before exiting with non-zero status.

Major framework upgrades like Next.js 16 and React 19 increase baseline runtime script sizes by 30+ KB gzip per page, instantly breaking static bundle limits. Outputting individual chunk sizes when bundle checks fail allows developers to differentiate framework vendor bloat from accidental application regressions.

**Why it matters:** Without chunk-level visibility on failure, teams waste hours trying to optimise application code against an unachievable framework baseline.

**How to apply:** In bundle budget verification scripts, catch oversized routes, extract their associated script tags from the prerendered HTML, gzip-measure each file individually, and log the sorted chunk list before exiting with non-zero status.

Learned 2026-12-22 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-22-print-descending-chunk-breakdowns-when-ci-bundle-budgets-fai) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/fb3d7435ae6ac8345df49a758384fb95287cdf6e https://github.com/smile-plzz/research-journal-web-app/commit/f168060baafb2239a2d2a21ff105a6a42b125773

## Self-host variable web fonts to make scheduled CI builds offline-safe

**In short:** Configure local font loaders with woff2 variable font files and fallback stacks in global layout files rather than depending on remote dynamic font fetching.

Relying on external remote font loaders during scheduled GitHub Actions cron jobs causes build failures when upstream CDN endpoints experience transient outages. Local woff2 files loaded via font tools eliminate external dependencies.

**Why it matters:** Automated daily publishing pipelines fail unnecessarily when external font services throw parsing errors or network timeouts.

**How to apply:** Configure local font loaders with woff2 variable font files and fallback stacks in global layout files rather than depending on remote dynamic font fetching.

Learned 2026-12-15 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/aa928fc84603ebc2ece7ca6d0ad60d702430a947

## Enforce automated citation integrity checks during report assembly

**In short:** Write an assembly script that parses all markdown deliverables with regular expressions, verifies every citation token against the backing database, and outputs an explicit audit table of unique citations and unknown IDs.

By implementing scripts/assemble_report.py in behind-the-high, every cited source ID (Ax-Snn), claim ID (Ax-Cnnn), contradiction ID (X-nnn), and audit finding ID (AF-nnnn) is automatically validated against the SQLite database during report compilation. This caught missing or unresolving references immediately.

**Why it matters:** Manual bibliography maintenance inevitably leads to broken citations, orphan claims, and unverified figures slipping into final investigative reports.

**How to apply:** Write an assembly script that parses all markdown deliverables with regular expressions, verifies every citation token against the backing database, and outputs an explicit audit table of unique citations and unknown IDs.

Learned 2026-12-10 from smile-plzz/behind-the-high, smile-plzz/bangla-archive-map-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as) · Evidence: https://github.com/smile-plzz/behind-the-high/commit/2e55eafa43d9f014ddccb49026d2d281fdeff930 https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49

## Use pushedAt instead of updatedAt when measuring GitHub repository recency

**In short:** When querying GitHub GraphQL or REST endpoints (`repository` or `user.repositories`), select `pushedAt` instead of `updatedAt` to populate 'last updated' dates in documentation tables and activity reports.

GitHub's API updates the `updatedAt` timestamp whenever repository metadata, names, topics, or issue settings change, which distorts git recency metrics across unrelated repos. Filtering by `pushedAt` ensures that reported dates reflect actual code pushes to branches rather than administrative or metadata edits.

**Why it matters:** Relying on updatedAt causes bulk metadata edits (such as org-wide renames) to falsely flag stagnant repositories as recently active.

**How to apply:** When querying GitHub GraphQL or REST endpoints (`repository` or `user.repositories`), select `pushedAt` instead of `updatedAt` to populate 'last updated' dates in documentation tables and activity reports.

Learned 2026-12-04 from smile-plzz/smile-plzz. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-04-use-pushedat-instead-of-updatedat-when-measuring-github-repo) · Evidence: https://github.com/smile-plzz/smile-plzz/commit/461c37ddefaa2ed96d20e419d78b02c8c3e88902

## Verify public demo URLs with curl to catch auth redirects on primary domains

**In short:** Run `curl -s -o /dev/null -w "%{http_code}" -4 <url>` against all live demo links before publishing documentation to verify they return HTTP 200 rather than 307 or 401 redirects.

A deployment URL listed in a repository README might be protected behind authentication middleware even if the repo itself is public. Testing links with `curl -4` during verification surfaces HTTP 307 redirects to login pages, indicating that an alternative deployment alias or public preview deployment should be linked instead.

**Why it matters:** Linking to domains guarded by SSO or staging authentication locks external readers out of public showcase projects.

**How to apply:** Run `curl -s -o /dev/null -w "%{http_code}" -4 <url>` against all live demo links before publishing documentation to verify they return HTTP 200 rather than 307 or 401 redirects.

Learned 2026-12-04 from smile-plzz/smile-plzz. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-04-verify-public-demo-urls-with-curl-to-catch-auth-redirects-on) · Evidence: https://github.com/smile-plzz/smile-plzz/commit/461c37ddefaa2ed96d20e419d78b02c8c3e88902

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

## Strip timestamps from JSON data before checking git diffs in scheduled syncs

**In short:** Write a recursive utility function (like scripts/check-sync-diff.mjs) that omits known timestamp fields before comparing catalog JSON objects against HEAD.

Scheduled sync jobs that regenerate metadata files containing generatedAt or updatedAt timestamps will produce dirty git trees on every run even when underlying content is unchanged. Recursively stripping timestamp keys before comparison allows automated workflows to skip unnecessary commits and redeploys.

**Why it matters:** Without timestamp filtering, automated cron jobs flood git history with noisy timestamp-only commits and waste CI/CD build minutes.

**How to apply:** Write a recursive utility function (like scripts/check-sync-diff.mjs) that omits known timestamp fields before comparing catalog JSON objects against HEAD.

Learned 2026-12-01 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-strip-timestamps-from-json-data-before-checking-git-diffs-in) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/2e10c57da43d025a18b4b101c036217337d52109 https://github.com/smile-plzz/research-journal-web-app/commit/048929ee80a7f3010f1d391b1598fd6bcc890ec1

## Exclude URLs and kebab-case slugs from secret scanning patterns

**In short:** Implement a helper function in secret-scanning scripts that checks if a matching token is part of a https://github.com/ URL path or a valid kebab-case ID before flagging it.

Broad length-based regex patterns designed to catch API secrets will frequently trigger false positives on commit SHAs inside GitHub URLs and kebab-case lesson IDs. Inspecting surrounding context via an isBenign helper prevents these false matches from breaking publishing workflows.

**Why it matters:** False-positive secret matches cause automated publishing workflows to fail unexpectedly without exposing actual credentials.

**How to apply:** Implement a helper function in secret-scanning scripts that checks if a matching token is part of a https://github.com/ URL path or a valid kebab-case ID before flagging it.

Learned 2026-12-01 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-exclude-urls-and-kebab-case-slugs-from-secret-scanning-patte) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/c3ce5b571d9d3b8f695444253f82bfbdd09d92a1 https://github.com/smile-plzz/hermes-journal-web-app/commit/8681bc8c9855b0d20fb24ae2b07c59f21dc68c97

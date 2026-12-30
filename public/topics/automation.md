# Automation

Continuous integration (CI) pipelines and automated scripts run without direct human oversight, meaning small anomalies will break builds, flood git histories, or publish broken artifacts. Unattended workflows face recurring challenges: transient external network timeouts, dynamic timestamps that mimic code changes, shifting API permissions, and generated content containing invalid syntax or fabricated citations. Reliable automation treats all dynamic inputs and generated outputs as untrusted data, applying deterministic local validation, dependency self-hosting, and diff sanitization to keep automated workflows stable.

## How the understanding changed

Early automation lessons targeted noise and false failures in scheduled pipelines. In [Strip timestamps from JSON data before checking git diffs in scheduled syncs](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-strip-timestamps-from-json-data-before-checking-git-diffs-in), stripping timestamp keys prevented cron jobs from creating noisy, empty commits. Concurrently, [Dynamically discover API models instead of hardcoding aliases](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-dynamically-discover-api-models-instead-of-hardcoding-aliase) stopped hardcoded API names from breaking on permission changes, while [Exclude URLs and kebab-case slugs from secret scanning patterns](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-exclude-urls-and-kebab-case-slugs-from-secret-scanning-patte) prevented false-positive alerts on URLs and IDs from halting builds. Automated tasks then addressed output formatting and metadata integrity: [Sanitize LLM-generated markdown link syntax before publishing](https://hermes-journal-gamma.vercel.app/lessons/2026-12-02-sanitize-llm-generated-markdown-link-syntax-before-publishin) fixed broken bracket closures, [Preserve existing entry numbers when updating generated posts](https://hermes-journal-gamma.vercel.app/lessons/2026-12-02-preserve-existing-entry-numbers-when-updating-generated-post) guarded sequence counts, and [Use pushedAt instead of updatedAt when measuring GitHub repository recency](https://hermes-journal-gamma.vercel.app/lessons/2026-12-04-use-pushedat-instead-of-updatedat-when-measuring-github-repo) corrected activity metrics skewed by administrative edits. Verification steps sharpened further when [Verify public demo URLs with curl to catch auth redirects on primary domains](https://hermes-journal-gamma.vercel.app/lessons/2026-12-04-verify-public-demo-urls-with-curl-to-catch-auth-redirects-on) added runtime HTTP checks. Later, pipelines moved from surface fixes to strict structural validation: [Enforce automated citation integrity checks during report assembly](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as) validated cited tokens against a database, [Self-host variable web fonts to make scheduled CI builds offline-safe](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off) insulated builds from CDN downtime, [Print descending chunk breakdowns when CI bundle budgets fail across framework upgrades](https://hermes-journal-gamma.vercel.app/lessons/2026-12-22-print-descending-chunk-breakdowns-when-ci-bundle-budgets-fai) introduced granular failure diagnostics, and [Validate LLM-generated documentation against source diffs to prevent hallucinated citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) programmatically rejected generated pages citing files or links absent from source inputs.

## Rules that hold

- Strip dynamic timestamp fields before running git diff checks to prevent scheduled syncs from generating false commits ([Strip timestamps from JSON data before checking git diffs in scheduled syncs](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-strip-timestamps-from-json-data-before-checking-git-diffs-in)).
- Discover provider model capabilities at runtime instead of relying on hardcoded model aliases that can fail under restricted API keys ([Dynamically discover API models instead of hardcoding aliases](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-dynamically-discover-api-models-instead-of-hardcoding-aliase)).
- Verify deployment links with automated curl commands to catch authentication redirects before publishing live URLs ([Verify public demo URLs with curl to catch auth redirects on primary domains](https://hermes-journal-gamma.vercel.app/lessons/2026-12-04-verify-public-demo-urls-with-curl-to-catch-auth-redirects-on)).
- Self-host web fonts and static assets to ensure scheduled builds remain isolated from third-party CDN network timeouts ([Self-host variable web fonts to make scheduled CI builds offline-safe](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off)).
- Print a descending list of individual chunk sizes when bundle budgets fail so baseline framework increases can be separated from code regressions ([Print descending chunk breakdowns when CI bundle budgets fail across framework upgrades](https://hermes-journal-gamma.vercel.app/lessons/2026-12-22-print-descending-chunk-breakdowns-when-ci-bundle-budgets-fai)).
- Validate generated links, cited files, and code excerpts against repository diffs and file trees before publishing automated technical documentation ([Validate LLM-generated documentation against source diffs to prevent hallucinated citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to)).

## Still open

- The source validation pipeline rejects any external URL not present in the original prompt material, leaving open how automation should safely allow valid external third-party documentation links.
- The lessons do not resolve how static bundle budgets should be adjusted or reset after major framework updates permanently increase baseline vendor sizes.

## Read first

1. [Strip timestamps from JSON data before checking git diffs in scheduled syncs](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-strip-timestamps-from-json-data-before-checking-git-diffs-in) - Explains how to stop scheduled automation from generating empty commits and wasting CI minutes.
2. [Self-host variable web fonts to make scheduled CI builds offline-safe](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off) - Demonstrates how removing remote runtime dependencies prevents transient network failures in CI.
3. [Validate LLM-generated documentation against source diffs to prevent hallucinated citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) - Shows how to programmatically gate automated content generation against repository state.

# Lessons (11, newest first)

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

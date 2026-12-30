## Background

Large language models can summarize software changes, but when asked to produce detailed technical documentation, they frequently invent details. A model writing about a code diff may hallucinate convenient helper functions, cite realistic-looking external documentation URLs that result in 404s, or reference file paths that never existed in the repository tree. When technical documentation feeds back into developer workflows or automated AI coding agents, these hallucinations cause subtle build breaks, broken hyperlinks, and confusion. Rather than relying solely on prompt instructions to enforce factual truth, pipelines can programmatically validate generated markdown directly against the raw inputs—such as diffs, file trees, and pull request metadata—before writing content to disk.

## What happened

In [pull request 3](https://github.com/smile-plzz/hermes-journal-web-app/pull/3), commit [e22c0deeefad6453b87b6646e0b165c15883eb73](https://github.com/smile-plzz/hermes-journal-web-app/commit/e22c0deeefad6453b87b6646e0b165c15883eb73) added `scripts/study-lessons.mjs` to expand concise lessons into full technical case studies. To keep generated content grounded, it introduced `scripts/lib/check.mjs`. The initial verification asserted that markdown links appeared in the provided material, backticked file paths existed in the git tree, and at least 80% of code lines matched the source diffs.

However, generated output could still include bare URLs or omit code excerpts for code-heavy commits. Commit [8650e85b0fe3b48c300d594ef3b904e94184bbbf](https://github.com/smile-plzz/hermes-journal-web-app/commit/8650e85b0fe3b48c300d594ef3b904e94184bbbf) updated `checkPage` to inspect bare URLs matching regex patterns alongside markdown links, and added `needsCode` validation when source diffs modify code files. If verification fails across two attempts, the script discards the full page and retains the short lesson.

## Why it happens

Language models operate on probabilistic token completion rather than strict set membership. Even with explicit prompt instructions forbidding invented details, models readily fabricate believable URLs, adjust code syntax to look cleaner, or refer to plausible file locations. Natural language instructions alone cannot reliably prevent hallucinated citations. Programmatic post-generation validation treats the model's response as an untrusted proposal. By verifying every referenced entity against deterministic source context—the git tree, the pull request body, and raw diff lines—the pipeline catches fabrications before publishing. Allowing up to 20% divergence in code lines accommodates minimal formatting adjustments or omissions while still enforcing verbatim fidelity to the material.

## What to do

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

## When it does not apply

This check assumes all valid references are present in the provided source material and repository tree. If a study page needs to cite external documentation or third-party specifications that were not in the diff or commit history, the link validator will reject the page unless that context is intentionally provided in the prompt material.

## How to check

Inspect generated markdown output for broken links, fabricated filenames, or invented APIs. To verify the validation works, run `node --test tests/pipeline.test.mjs`, which tests `checkPage` against fabricated URLs, non-existent files, missing code excerpts, and unauthorized code changes.

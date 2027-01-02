## Background

In structured archives and research maps, historical statements cite evidence using alphanumeric identifier tags such as `SRC-HIST-004`. During data compilation, automated build scripts parse these tags out of text strings to resolve metadata like URLs and titles, turning citations into numbered interactive links. Authors writing event summaries and competing accounts frequently write citations using human conventions: separating IDs with semicolons or brackets (`[SRC-CHR-004; SRC-CHR-005]`) or abbreviating repeated prefixes (`SRC-HIST-004, -008`). If a citation parser expects only full identifiers separated by standard whitespace or commas, shorthand references fail tokenization and render as raw text.

## What happened

In the archive map web application, 57 citation tags were failing to link properly, remaining visible as raw bracketed text such as `[SRC-CHR-004; SRC-CHR-005]`, while human shorthand like `SRC-HIST-004, -008` failed resolution. Furthermore, when bilingual translations were introduced, mismatched source references between English and Bengali threatened data consistency. In [pull request #1](https://github.com/smile-plzz/bangla-archive-map-web-app/pull/1), merged in commit [ca76c31](https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49), the build pipeline resolved the shorthand formats and converted raw tags into numbered links. The build was configured with automated unit test checks that fail if translated texts cite different sources from the English originals. While the original lesson suggested ranges like `SRC-011 to -015` were expanded, the repository material specifically documents resolving hyphenated prefix shorthand (`SRC-HIST-004, -008`) and semicolon delimiters.

## Why it happens

Citations in research databases often begin as human-authored prose in tabular datasets or translation tables like `data/translations/texts_bn.csv`. Authors naturally adopt abbreviated forms to save space and reduce repetitive typing. A naive parser tokenizes citation strings strictly on delimiters or matches a single regex pattern that requires the full ID prefix (`SRC-...`). When encountering shorthand suffixes like `-008` or semicolon-separated groupings, standard lookups in `sources.json` fail because `-008` is not a registered source key. Without a preprocessing step to normalize delimiters and re-attach prefixes, the parser ignores or invalidates incomplete tokens, leaving citations as plain text.

## What to do

Ensure that data compilation normalizes citation strings before looking up keys. In `data/translations/texts_bn.csv`, entries standardize on explicit source IDs and uniform delimiters:

```csv
EVT-1776-HIST-01,summary,"Resistance to Company revenue demands (SRC-HIST-004, SRC-HIST-008).","কোম্পানির রাজস্ব দাবির বিরুদ্ধে প্রতিরোধ (SRC-HIST-004, SRC-HIST-008)।",machine
EVT-2013-CHR-01,summary,"Villages attacked after an abduction rumour; 35+ houses burned, 277 looted [SRC-CHR-004; SRC-CHR-005].",অপহরণের গুজবের পর গ্রামে হামলা; ৩৫টির বেশি ঘর পোড়ানো ও ২৭৭টি লুট হয় [SRC-CHR-004; SRC-CHR-005]।,machine
```

Before dictionary lookup, parse both bracketed tags and delimited sequences, expanding abbreviated suffixes (like `-008` following `SRC-HIST-004`) back to their fully qualified identifiers. Add build validation to guarantee that localized texts cite the exact same set of resolved source keys as the source language.

## When it does not apply

Normalization rules depend on predictable naming conventions. If source IDs do not follow a fixed prefix structure (such as `SRC-LAYER-NUM`), prefix inheritance cannot safely determine what prefix an abbreviated suffix belongs to. Shorthand expansion also increases build-time validation complexity if source tags contain unintentional hyphens or minus signs within narrative prose.

## How to check

Run unit tests and build scripts against the dataset. Verify that the build succeeds and flags any mismatched citations between translations. In the user interface, inspect event drawers to ensure no tags appear as raw bracketed text like `[SRC-CHR-004; SRC-CHR-005]` or unlinked suffixes like `-008`, and confirm that every citation renders as an active, numbered link.

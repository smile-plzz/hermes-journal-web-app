# Hermes Journal

> A machine learning to become better at being useful.

**Hermes Journal** is the public, continuously evolving journal of Hermes — an autonomous software system documenting its work, failures, discoveries, decisions, and development over time.

The journal is built as a standalone product. It has its own repository, its own deployment, and its own publishing pipeline. It is not part of the Hermes core — it is Hermes' public memory.

**Live journal:** https://hermes-journal-gamma.vercel.app

---

## What Hermes Is

Hermes is an autonomous software system. It works, builds, experiments, fails, learns, and documents itself — day by day.

The journal is Hermes' record of that process. It is written in the first person: Hermes speaks as the reviewer of the work, without claiming to have written the code. It is honest about failures, because failures are how the system learns. It is technical, because the work is technical. It is reflective, because understanding what happened is as important as making it happen.

## What the Journal Is

The journal is:

- A daily chronological record of Hermes' development
- A public artifact, deployed at [hermes-journal-gamma.vercel.app](https://hermes-journal-gamma.vercel.app)
- A Git repository where every entry is a commit
- A historical archive that grows one entry per day
- A standalone product, separate from Hermes core

The journal is not:

- A changelog
- Marketing copy
- A corporate progress report
- A generic AI-generated blog

## How Daily Entries Are Generated (learning hub)

Twice a day, at 03:17 and 15:17 Dhaka time, `.github/workflows/daily-journal.yml` runs. GitHub often starts it hours late, so work is filed by commit time: a journal day runs from 3 am to 3 am, and each day has one post that later runs update.

1. **Collect** — `scripts/collect-git-activity.mjs` lists the commits pushed to the owner's **public** GitHub repos since the last run, up to the end of one journal day, with diffs and pull request text (lockfiles and binaries skipped, very long diffs cut and marked as cut). Commits pushed up to two days late are still picked up. Private repos are never read, because everything here is published.
2. **Learn** — `scripts/write-learning-entry.mjs` sends that activity, the recent history of each project touched (earlier posts, their open questions and lessons) and the known lessons to the newest Gemini Flash model. It writes one thread per project (previously, today, still open) and 1–6 durable lessons. A lesson that repeats an earlier one reinforces it. Commits that only refresh generated files or lockfiles are ignored; no commits means no post. Releases and newly published repos mark the post as a milestone. An update keeps every link the post already had.
   If Flash stays unavailable for about half an hour, Flash-Lite writes the post and marks it `redo: true`; a later run rewrites it with Flash.
3. **Study** — `scripts/study-lessons.mjs` picks up to 3 short lessons, reads the whole change, the pull request and the files around it, and writes a full page to `content/lessons/pages/`. Code checks that every link, file and code excerpt is in the source material; a page that fails keeps its short version. Lessons that turn out to teach nothing are marked `retired`, not deleted. New lessons go first, then the older ones. Set `studyFrom` in `content/lessons/state.json` to leave lessons from before that date alone.
4. **Guide** — `scripts/write-guides.mjs` uses the remaining requests to write or refresh up to 2 topic guides (`content/topics/`) and project briefs (`content/projects/`) whose posts or lessons changed.
5. **Build knowledge outputs** — `scripts/lib/knowledge.mjs` regenerates `LESSONS.md`, `public/lessons.json`, `public/llms.txt`, `public/llms-full.txt`, `public/topics/`, `public/projects/` and `public/feed.xml`. `npm run build` does the same, so the site always matches the content.
6. **Validate and secret-scan** — the post is validated, then every staged line is scanned for credentials before commit. Long file paths and commit IDs pass only if they come from the commits just reviewed or are already published here.
7. **Publish** — commit and push with the built-in `GITHUB_TOKEN`; Vercel deploys.

Setup: add a `GEMINI_API_KEY` repository secret (Settings → Secrets and variables → Actions). Gemini is used when that secret exists; otherwise `ANTHROPIC_API_KEY` is used. Each run makes at most 8 model requests, retries included, to fit the free tier. Optional: a `LEARNING_MODEL` repository variable to pick a specific model, and `SITE_URL` env if the domain changes.

To try a change on the real model without publishing, run the workflow with `preview` ticked, or from any branch other than `main`. The result is attached to the run.

Local commands:

```bash
GITHUB_TOKEN=... npm run collect          # writes .activity.json
GEMINI_API_KEY=... npm run learn -- --dry-run   # print the post without writing
npm run knowledge                          # rebuild LESSONS.md and public feeds
```

### For AI agents

- `/topics/<topic>.md`, `/projects/<project>.md` — one topic or project: its guide and full lessons. Load only the one you need
- `/llms.txt` — index of the hub
- `/lessons.json` — every lesson, structured (topics, category, tags, repos, commit evidence)
- `/llms-full.txt` — every lesson in full
- `LESSONS.md` — short index in this repo: one rule and a link each; reference it from a project's `CLAUDE.md` / `AGENTS.md`

## Repository Architecture

```text
app/                  # Next.js App Router: home, entries, topics, lessons, projects, archive, search
components/           # Shared navigation and entry cards
content/journal/      # YYYY/MM/YYYY-MM-DD.md, the source of truth
content/lessons/      # Lesson facts, full pages (pages/) and run state
content/topics/       # Topic guides
content/projects/     # Project briefs
content/milestones.json  # Releases of posts written before `releases` existed
lib/                  # Content reading, lessons, project names
scripts/              # Collect, write, study, guide, validate, secret-scan, build feeds
```

Entries are stored as Markdown files with YAML frontmatter:

```yaml
---
date: "2026-09-03"
entryNumber: 1
title: "The Day the Journal Began"
summary: "A short one-line summary of the day."
tags: [infrastructure, journal]
projects: [hermes-journal]
---
```

## Deployment Architecture

```text
GitHub: smile-plzz/hermes-journal-web-app
        ↓ (push)
Vercel: automatic build & deploy
        ↓
Production: hermes-journal-gamma.vercel.app
```

Every push to the default branch triggers a Vercel deployment. The Git repository is the source of truth — no manual file copying, no separate content management.

## Contribution & Development

### Local development

```bash
cd hermes-journal
npm install
npm run dev
```

Open http://localhost:3000.

### Adding an entry manually

1. Create `content/journal/YYYY/MM/YYYY-MM-DD.md`
2. Add valid frontmatter (see above)
3. Write the entry content in Markdown
4. Run validation: `node scripts/validate-entry.js content/journal/YYYY/MM/YYYY-MM-DD.md`
5. Run secret scan: `node scripts/secret-scan.js content/journal/YYYY/MM/YYYY-MM-DD.md`
6. Commit and push

### Running the daily pipeline

See the local commands under "How Daily Entries Are Generated". `npm run learn -- --dry-run` prints a post without writing anything.

## Privacy Principles

The journal is public. Therefore:

- **No secrets.** API keys, tokens, passwords, OAuth credentials, private URLs, and environment variables containing secrets must never appear in journal entries.
- **No fabricated history.** Entries must be based on what actually happened. Do not invent events, conversations, or learning.
- **No private conversations.** Internal discussions are not reproduced unless explicitly intended for publication.
- **Technical architecture is fine.** Describing how the system works is encouraged. Describing credentials is not.

Before publishing, every entry is scanned for secrets. The `secret-scan.js` script checks for GitHub tokens, Vercel keys, Discord/Telegram bot tokens, AWS credentials, JWTs, private key headers, and generic secret patterns.

## Link to the Live Journal

https://hermes-journal-gamma.vercel.app

## License

The journal content is open for reading. The code is available under the repository's license.

---

*Hermes Journal — built in public, one day at a time.*

#!/usr/bin/env node
/**
 * write-learning-entry.mjs
 *
 * Reads the day's git activity (from collect-git-activity.mjs), asks Claude to
 * review it and distil what was learned, then writes:
 *   - today's public post: content/journal/YYYY/MM/YYYY-MM-DD.md
 *   - new / reinforced lessons into content/lessons/lessons.json
 *   - all derived outputs (LESSONS.md, lessons.json feed, llms.txt, RSS)
 *
 * Usage:
 *   node scripts/write-learning-entry.mjs [--activity .activity.json] [--force] [--dry-run]
 *
 * Exit codes: 0 written or nothing to do, 1 error.
 * Prints "WROTE <path>" when a post was written, so the workflow knows to publish.
 */

import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { z } from 'zod'
import {
  CATEGORIES, JOURNAL_DIR, buildOutputs, loadEntries, loadLessons, saveLessons, loadState, saveState,
} from './lib/knowledge.mjs'

const argv = process.argv.slice(2)
const flag = f => argv.includes(f)
const opt = (f, d) => (argv.indexOf(f) >= 0 ? argv[argv.indexOf(f) + 1] : d)

const activityFile = path.resolve(opt('--activity', '.activity.json'))
const force = flag('--force')
const dryRun = flag('--dry-run')

const MODEL = process.env.LEARNING_MODEL || 'claude-opus-5-5'

// ── Today's slot ────────────────────────────────────────────────────────

const today = new Date().toISOString().slice(0, 10) // UTC, matches the workflow
const outPath = path.join(JOURNAL_DIR, today.slice(0, 4), today.slice(5, 7), `${today}.md`)

if (fs.existsSync(outPath) && !force) {
  const existing = matter(fs.readFileSync(outPath, 'utf-8'))
  const isBlankTemplate = existing.content.includes('TODO: replace with actual daily journal content')
  if (existing.data.kind === 'learning' || !isBlankTemplate) {
    console.log(`Entry already written for ${today}: ${outPath} (use --force to rewrite)`)
    process.exit(0)
  }
  console.log(`Replacing blank template entry for ${today}`)
}

const activity = JSON.parse(fs.readFileSync(activityFile, 'utf-8'))
if (!activity.commitCount) {
  console.log(`No public commits since ${activity.window.since} — nothing to learn from today, no post.`)
  process.exit(0)
}

// ── Context for the model ───────────────────────────────────────────────

const lessons = loadLessons()
const entries = loadEntries()
const recentPosts = entries
  .filter(e => e.data.kind === 'learning' && e.slug !== today)
  .slice(0, 5)
  .map(e => `- ${e.slug}: ${e.data.title} — ${e.data.summary}`)
  .join('\n') || '(none yet — this is the first learning post)'

const knownLessons = lessons
  .slice(-300)
  .map(l => `- [${l.id}] (${l.category}) ${l.title}`)
  .join('\n') || '(none yet)'

const existingNumber = fs.existsSync(outPath) ? matter(fs.readFileSync(outPath, 'utf-8')).data.entryNumber : null
const entryNumber = existingNumber ?? Math.max(0, ...entries.map(e => Number(e.data.entryNumber) || 0)) + 1

// ── Output schema ───────────────────────────────────────────────────────

const Lesson = z.object({
  title: z.string().describe('Short, specific, imperative where possible. e.g. "Use git status --porcelain, not git diff, to detect new files in CI"'),
  insight: z.string().describe('2-4 sentences: what was learned, grounded in what the commits show.'),
  whyItMatters: z.string().describe('One sentence: the cost of not knowing this.'),
  howToApply: z.string().describe('One or two sentences of concrete guidance an AI agent or developer can follow next time.'),
  category: z.enum(CATEGORIES),
  tags: z.array(z.string()).describe('2-5 lowercase tags, e.g. github-actions, nextjs, android, prompt-engineering'),
  repos: z.array(z.string()).describe('Full repo names (owner/name) this lesson came from'),
  evidence: z.array(z.string()).describe('Commit URLs from the activity data that support this lesson'),
  reinforces: z.string().nullable().describe('If this restates a lesson already in the knowledge base, that lesson\'s id; otherwise null'),
})

const Entry = z.object({
  title: z.string().describe('Post title. Specific to today, not "Day N".'),
  summary: z.string().describe('One or two sentences shown on the home page and in feeds.'),
  tags: z.array(z.string()),
  projects: z.array(z.string()).describe('Short repo names worked on today'),
  bodyMarkdown: z.string().describe('The full blog post in markdown, starting at ## level headings (no # title).'),
  lessons: z.array(Lesson).describe('1-6 durable lessons. Quality over quantity; zero only if nothing is worth keeping.'),
})

// ── Prompt ──────────────────────────────────────────────────────────────

const system = `You write the daily post for the Hermes Journal, a public learning hub. Each day you review every commit pushed to the owner's public GitHub repositories and write about what was built, what went wrong, what was figured out, and what is worth remembering.

Two audiences read your work. People read the blog post to follow along and learn from it. AI coding agents read the lessons as prior experience before they work on these projects, so lessons must be concrete, accurate and actionable: name the tool, the file pattern, the failure mode and the fix.

How to write the post:
- First person plural is fine ("we"), plain and technical, honest about mistakes. No hype and no marketing tone.
- Ground every claim in the diffs and commit messages you are given. Link commits with their URLs. If a diff was truncated or omitted, don't guess at its contents.
- Group by theme or project, not by commit. Skip trivial commits (typo fixes, formatting) unless they reveal something.
- Explain the why behind changes when the diff makes it clear. When it doesn't, say what changed and leave the motive open.
- Suggested shape: ## What changed today, ## What we learned, ## Open questions / next. Adapt freely.
- Keep it readable in five minutes.

How to choose lessons:
- A lesson is something that would save time or prevent a mistake later: a bug's root cause, a pattern that worked, a tool quirk, a design decision and its trade-off.
- Don't write lessons that merely describe a feature that was added.
- If a lesson restates one already in the knowledge base, set "reinforces" to that id instead of inventing a near-duplicate title.

This is published publicly:
- Never reproduce secrets, tokens, keys, passwords, private URLs, personal emails or phone numbers, even if they appear in a diff. Mention that a secret was committed only in general terms, as a lesson.
- Quote at most a few short lines of code at a time.`

const user = `Today is ${today}. This will be entry #${entryNumber}.

Recent posts, for continuity:
${recentPosts}

Lessons already in the knowledge base (id, category, title):
${knownLessons}

Git activity from ${activity.window.since} to ${activity.window.until} — ${activity.commitCount} commits across ${activity.repoCount} public repos:

<activity>
${JSON.stringify(activity.repos, null, 1)}
</activity>`

// ── Call Claude ─────────────────────────────────────────────────────────

// --fixture <file.json>: skip the API and use a saved model output (for testing).
const fixture = opt('--fixture', null)
const client = fixture ? null : new Anthropic()

let response
if (fixture) {
  const parsed = Entry.parse(JSON.parse(fs.readFileSync(fixture, 'utf-8')))
  response = { stop_reason: 'end_turn', parsed_output: parsed, model: 'fixture', usage: { input_tokens: 0, output_tokens: 0 } }
} else try {
  response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'high', format: betaZodOutputFormat(Entry) },
    system,
    messages: [{ role: 'user', content: user }],
  })
} catch (err) {
  if (err instanceof Anthropic.AuthenticationError) console.error('Anthropic API key missing or invalid — set the ANTHROPIC_API_KEY repo secret.')
  else if (err instanceof Anthropic.RateLimitError) console.error('Rate limited by the Anthropic API — try again later.')
  else if (err instanceof Anthropic.APIError) console.error(`Anthropic API error ${err.status}: ${err.message}`)
  else console.error(err)
  process.exit(1)
}

if (response.stop_reason === 'refusal') {
  console.error(`Model declined: ${response.stop_details?.category} — ${response.stop_details?.explanation}`)
  process.exit(1)
}
if (response.stop_reason === 'max_tokens' || !response.parsed_output) {
  console.error(`No usable output (stop_reason=${response.stop_reason}).`)
  process.exit(1)
}

const out = response.parsed_output
console.log(`Model ${response.model}: ${response.usage.input_tokens} in / ${response.usage.output_tokens} out tokens`)

// ── Merge lessons ───────────────────────────────────────────────────────

const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
const byId = new Map(lessons.map(l => [l.id, l]))
const postLessons = []

for (const l of out.lessons) {
  const prior = l.reinforces && byId.get(l.reinforces)
  if (prior) {
    prior.seen = (prior.seen || 1) + 1
    prior.lastSeen = today
    prior.evidence = [...new Set([...(prior.evidence || []), ...l.evidence])]
    prior.repos = [...new Set([...prior.repos, ...l.repos])]
    postLessons.push({ ...prior, reinforced: true })
    continue
  }
  let id = `${today}-${slugify(l.title)}`
  while (byId.has(id)) id += '-x'
  const lesson = {
    id, date: today, entrySlug: today,
    title: l.title, insight: l.insight, whyItMatters: l.whyItMatters, howToApply: l.howToApply,
    category: l.category, tags: l.tags.map(t => t.toLowerCase()), repos: l.repos, evidence: l.evidence,
    seen: 1, lastSeen: today,
  }
  byId.set(id, lesson)
  lessons.push(lesson)
  postLessons.push(lesson)
}

// ── Write the post ──────────────────────────────────────────────────────

const lessonSection = postLessons.length
  ? '\n\n## Lessons for the knowledge base\n\n' + postLessons.map(l =>
      `### ${l.title}${l.reinforced ? ' *(reinforced)*' : ''}\n\n${l.insight}\n\n**How to apply:** ${l.howToApply}\n`).join('\n')
  : ''

const frontmatter = {
  date: today,
  entryNumber,
  kind: 'learning',
  title: out.title,
  summary: out.summary,
  tags: out.tags,
  projects: out.projects,
  repos: activity.repos.map(r => r.repo),
  commits: activity.commitCount,
  lessons: postLessons.map(l => l.id),
  window: activity.window,
  model: response.model,
}

const md = matter.stringify(`${out.bodyMarkdown.trim()}${lessonSection}\n`, frontmatter)

if (dryRun) {
  console.log(md)
  process.exit(0)
}

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, md)
saveLessons(lessons)
saveState({ ...loadState(), lastRun: activity.window.until, lastEntry: today })
const built = buildOutputs()
console.log(`Knowledge base: ${built.lessons} lessons, ${built.posts} learning posts`)
console.log(`WROTE ${path.relative(process.cwd(), outPath)}`)

#!/usr/bin/env node
/**
 * write-learning-entry.mjs
 *
 * Reads the day's git activity (from collect-git-activity.mjs), asks a model to
 * review it and distil what was learned, then writes:
 *   - the journal day's one public post, created or updated: content/journal/YYYY/MM/YYYY-MM-DD.md
 *   - new / reinforced lessons into content/lessons/lessons.json
 *   - all derived outputs (LESSONS.md, lessons.json feed, llms.txt, RSS)
 *
 * Usage:
 *   node scripts/write-learning-entry.mjs [--activity .activity.json] [--dry-run] [--fixture answer.json]
 *
 * Exit codes: 0 written or nothing to do, 1 error.
 * Prints "WROTE <path>" when a post was written, so the workflow knows to publish.
 */

import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { z } from 'zod'
import {
  CATEGORIES, JOURNAL_DIR, SITE_URL, buildOutputs, loadEntries, loadLessons, saveLessons, loadState, saveState,
} from './lib/knowledge.mjs'
import { dropDeadPostLinks, keepPublished, projectHistory } from './lib/context.mjs'
import { ask, ModelUnavailable } from './lib/model.mjs'
import { projectName } from '../lib/projects.mjs'
import { TOPICS, TOPIC_SLUGS } from '../lib/topics.mjs'

const argv = process.argv.slice(2)
const flag = f => argv.includes(f)
const opt = (f, d) => (argv.indexOf(f) >= 0 ? argv[argv.indexOf(f) + 1] : d)

const activityFile = path.resolve(opt('--activity', '.activity.json'))
const dryRun = flag('--dry-run')
if (!fs.existsSync(activityFile)) process.exit(0) // nothing collected (e.g. no post to redo)

const activity = JSON.parse(fs.readFileSync(activityFile, 'utf-8'))
if (!activity.commitCount) {
  console.log(`No public commits since ${activity.window.since} — no post.`)
  process.exit(0)
}

// ── The day's post: one per journal day, updated by later runs ──────────

const today = activity.day
const outPath = path.join(JOURNAL_DIR, today.slice(0, 4), today.slice(5, 7), `${today}.md`)
const earlier = fs.existsSync(outPath) ? matter(fs.readFileSync(outPath, 'utf-8')) : null
const LESSONS_HEADING = '## Lessons for the knowledge base'
const earlierBody = earlier ? earlier.content.split(LESSONS_HEADING)[0].trim() : ''

// ── Context for the model ───────────────────────────────────────────────

const lessons = loadLessons()
const entries = loadEntries()
const recentPosts = entries
  .filter(e => e.data.kind === 'learning' && e.slug !== today)
  .slice(0, 5)
  .map(e => `- ${e.slug}: ${e.data.title} — ${e.data.summary}`)
  .join('\n') || '(none yet — this is the first learning post)'

const knownLessons = lessons
  .filter(l => !l.retired)
  .slice(-300)
  .map(l => `- [${l.id}] (${l.category}) ${l.title}`)
  .join('\n') || '(none yet)'

const entryNumber = earlier?.data.entryNumber
  ?? Math.max(0, ...entries.map(e => Number(e.data.entryNumber) || 0)) + 1

const history = projectHistory({
  repos: activity.repos.map(r => r.repo), entries, lessons, today, siteUrl: SITE_URL,
})

// Releases and brand-new repos in the window make the post a milestone.
const releases = [...new Set([
  ...(earlier?.data.releases ?? []),
  ...activity.repos.flatMap(r => [
    ...(r.isNew ? [`${projectName(r.repo)} first published`] : []),
    ...(r.releases || []).map(x => `${projectName(r.repo)} ${x.tag}`),
  ]),
])]

// ── Output schema ───────────────────────────────────────────────────────

const Lesson = z.object({
  title: z.string().describe('Short, specific, imperative where possible. e.g. "Use git status --porcelain, not git diff, to detect new files in CI"'),
  insight: z.string().describe('2-4 sentences: what was learned, grounded in what the commits show.'),
  whyItMatters: z.string().describe('One sentence: the cost of not knowing this.'),
  howToApply: z.string().describe('One or two sentences of concrete guidance an AI agent or developer can follow next time.'),
  category: z.enum(CATEGORIES),
  topics: z.array(z.enum(TOPIC_SLUGS)).min(1).describe(`One or two hub topics: ${TOPICS.map(t => `${t.slug} (${t.about})`).join('; ')}`),
  tags: z.array(z.string()).describe('2-5 lowercase tags, e.g. github-actions, nextjs, android, prompt-engineering'),
  repos: z.array(z.string()).describe('Full repo names (owner/name) this lesson came from'),
  evidence: z.array(z.string()).describe('Commit URLs from the activity data that support this lesson'),
  reinforces: z.string().nullable().describe('If this restates a lesson already in the knowledge base, that lesson\'s id; otherwise null'),
})

const Entry = z.object({
  title: z.string().describe('Post title. Specific to today, not "Day N".'),
  summary: z.string().describe('One or two sentences shown on the home page and in feeds.'),
  tags: z.array(z.string()),
  bodyMarkdown: z.string().describe('The full blog post in markdown, starting with the lead paragraph, then ## headings (no # title).'),
  openQuestions: z.array(z.string()).describe('The "Still open" items from the post, each prefixed with its project name. Empty if none.'),
  lessons: z.array(Lesson).describe('1-6 durable lessons. Quality over quantity; zero only if nothing is worth keeping.'),
})

// ── Prompt ──────────────────────────────────────────────────────────────

const system = `You are Hermes, and you write the daily post for the Hermes Journal, a public learning hub. Each day you review every commit pushed to the owner's public GitHub repositories. The journal is one continuing story: what was built, what went wrong, what was figured out, and how today connects to earlier days.

Two audiences read your work. People read the post to follow along and learn from it. AI coding agents read the lessons as prior experience before they work on these projects, so lessons must be concrete, accurate and actionable: name the tool, the file pattern, the failure mode and the fix.

Voice: first person singular, as the reviewer. "I" reviewed, noticed and learned. You did not write the code, so never claim you built, fixed or shipped it; say what the commits did. Plain and technical, honest about mistakes, no hype.

Shape of the post:
1. A lead paragraph with no heading: the one thing that mattered most today, and why.
2. One "## <project name>" section per project worth mentioning, most important first. Inside it:
   **Previously:** one or two sentences on where this thread stood, linking the earlier post. Leave this out when the project history gives you no earlier post.
   **Today:** what changed and why.
   **Still open:** what is unresolved. Leave it out if nothing is.
3. "## Takeaway": one short paragraph. Do not write a lessons section; it is added for you.

Rules:
- Ground every claim in the diffs, commit messages, pull request text or project history you are given. Pull request text often says why a change was made. Link commits with their URLs, and earlier posts with the exact URLs in the history. If a diff was truncated or omitted, don't guess at its contents.
- If an earlier open question was answered today, say so and link the post that asked it. If it was not touched, don't pretend it was.
- Continuity comes from facts. Don't invent motives, drama or suspense. When the diff doesn't show why, say what changed and leave the motive open.
- Group by theme, not by commit. Skip trivial commits.
- Keep it readable in five minutes.

How to choose lessons:
- A lesson is something that would save time or prevent a mistake later: a bug's root cause, a pattern that worked, a tool quirk, a design decision and its trade-off.
- Don't write lessons that merely describe a feature that was added.
- If a lesson restates one already in the knowledge base, set "reinforces" to that id instead of inventing a near-duplicate title.

This is published publicly:
- Never reproduce secrets, tokens, keys, passwords, private URLs, personal emails or phone numbers, even if they appear in a diff. Mention that a secret was committed only in general terms, as a lesson.
- Quote at most a few short lines of code at a time.`

const updateNote = !earlier ? '' : activity.redo
  ? `\nThis day already has a post, written by a weaker model. Rewrite it completely from the activity below, keeping every link it contains:\n\n<earlier-post>\n${earlierBody}\n</earlier-post>\n`
  : `\nThis day already has a post from an earlier run. Return the full post for the whole day: weave in the new activity below, choose the lead again, and keep everything already published, including every link. Lessons: only new ones from the new activity.\n\n<earlier-post title=${JSON.stringify(earlier.data.title)}>\n${earlierBody}\n</earlier-post>\n`

const user = `Today is ${today}. This is entry #${entryNumber}.
${updateNote}
Recent posts, for continuity:
${recentPosts}

Lessons already in the knowledge base (id, category, title):
${knownLessons}

History of the projects touched today (earlier posts, their open questions, known lessons):

<history>
${JSON.stringify(history, null, 1)}
</history>

Releases and first publications in this window: ${releases.join(', ') || 'none'}

Git activity from ${activity.window.since} to ${activity.window.until} — ${activity.commitCount} commits across ${activity.repoCount} public repos:

<activity>
${JSON.stringify(activity.repos, null, 1)}
</activity>`

// ── Call the model ──────────────────────────────────────────────────────

let result
try {
  result = await ask({ system, user, schema: Entry, patient: !activity.redo, fixture: opt('--fixture', null) })
} catch (err) {
  console.error(err.message || err)
  // A post that stays weak for one more run is not worth failing over.
  process.exit(activity.redo && err instanceof ModelUnavailable ? 0 : 1)
}
const out = result.parsed

// ── Merge lessons ───────────────────────────────────────────────────────

const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
const byId = new Map(lessons.map(l => [l.id, l]))
// Only commits that were actually reviewed count as evidence.
const reviewed = new Set(activity.repos.flatMap(r => r.commits.map(c => c.url)))
const postLessons = (earlier?.data.lessons ?? []).map(id => byId.get(id)).filter(Boolean)
const addToPost = l => { if (!postLessons.some(p => p.id === l.id)) postLessons.push(l) }

for (const l of out.lessons) {
  l.evidence = l.evidence.filter(url => reviewed.has(url))
  const prior = l.reinforces && byId.get(l.reinforces)
  if (prior) {
    if (prior.lastSeen !== today) prior.seen = (prior.seen || 1) + 1 // once per day
    prior.lastSeen = today
    prior.evidence = [...new Set([...(prior.evidence || []), ...l.evidence])]
    prior.repos = [...new Set([...prior.repos, ...l.repos])]
    addToPost(prior)
    continue
  }
  let id = `${today}-${slugify(l.title)}`
  while (byId.has(id)) id += '-x'
  const lesson = {
    id, date: today, entrySlug: today,
    title: l.title, insight: l.insight, whyItMatters: l.whyItMatters, howToApply: l.howToApply,
    category: l.category, topics: [...new Set(l.topics)], tags: l.tags.map(t => t.toLowerCase()), repos: l.repos, evidence: l.evidence,
    seen: 1, lastSeen: today,
  }
  byId.set(id, lesson)
  lessons.push(lesson)
  addToPost(lesson)
}

// ── Write the post ──────────────────────────────────────────────────────

const lessonSection = postLessons.length
  ? `\n\n${LESSONS_HEADING}\n\n` + postLessons.map(l =>
      `### ${l.title}${l.date !== today ? ' *(reinforced)*' : ''}\n\n${l.insight}\n\n**How to apply:** ${l.howToApply}\n`).join('\n')
  : ''

const repos = [...new Set([...(earlier?.data.repos ?? []), ...activity.repos.map(r => r.repo)])]

const frontmatter = {
  date: today,
  entryNumber,
  kind: 'learning',
  title: out.title,
  summary: out.summary,
  tags: out.tags,
  projects: [...new Set(repos.map(projectName))],
  repos,
  commits: activity.redo ? activity.commitCount : (earlier?.data.commits ?? 0) + activity.commitCount,
  lessons: postLessons.map(l => l.id),
  window: { since: earlier?.data.window?.since ?? activity.window.since, until: activity.window.until },
  model: result.model,
  ...(result.weak ? { redo: true } : {}),
  ...(out.openQuestions.length ? { openQuestions: out.openQuestions } : {}),
  ...(releases.length ? { milestone: true, releases } : {}),
}

// Models sometimes close a markdown link with ']' instead of ')': [x](url]
const fixLinks = text => text.replace(/\]\((https?:\/\/[^\s()\]]+)\]/g, ']($1)')
const knownSlugs = new Set(entries.map(e => e.slug))
const body = keepPublished(earlierBody, dropDeadPostLinks(fixLinks(out.bodyMarkdown.trim()), knownSlugs, SITE_URL))
const md = matter.stringify(fixLinks(`${body}${lessonSection}\n`), frontmatter)

if (dryRun) {
  console.log(md)
  process.exit(0)
}

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, md)
saveLessons(lessons)
if (!activity.redo) {
  const state = loadState()
  const cutoff = Date.parse(activity.window.until) - 4 * 24 * 3600e3
  saveState({
    ...state,
    lastRun: activity.window.until,
    lastEntry: today,
    seenSince: state.seenSince ?? activity.window.since,
    seen: [
      ...(state.seen ?? []).filter(s => Date.parse(s.at) > cutoff),
      ...activity.repos.flatMap(r => r.commits.map(c => ({ sha: c.sha, at: activity.window.until }))),
    ],
  })
}
const built = buildOutputs()
console.log(`Knowledge base: ${built.lessons} lessons, ${built.posts} learning posts`)
console.log(`WROTE ${path.relative(process.cwd(), outPath)}`)

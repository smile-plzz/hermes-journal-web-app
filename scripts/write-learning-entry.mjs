#!/usr/bin/env node
/**
 * write-learning-entry.mjs
 *
 * Reads the day's git activity (from collect-git-activity.mjs), asks a model to
 * review it (Gemini or Claude) and distil what was learned, then writes:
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
import { z } from 'zod'
import {
  CATEGORIES, JOURNAL_DIR, SITE_URL, buildOutputs, loadEntries, loadLessons, saveLessons, loadState, saveState,
} from './lib/knowledge.mjs'
import { dropDeadPostLinks, projectHistory } from './lib/context.mjs'
import { projectName } from '../lib/projects.mjs'

const argv = process.argv.slice(2)
const flag = f => argv.includes(f)
const opt = (f, d) => (argv.indexOf(f) >= 0 ? argv[argv.indexOf(f) + 1] : d)

const activityFile = path.resolve(opt('--activity', '.activity.json'))
const force = flag('--force')
const dryRun = flag('--dry-run')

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

// Keep the number of a real post being rewritten; a blank template's number
// is unreliable (the old generator restarted at 1 each month).
const existing = fs.existsSync(outPath) ? matter(fs.readFileSync(outPath, 'utf-8')).data : null
const entryNumber = existing?.kind === 'learning' && existing.entryNumber
  ? existing.entryNumber
  : Math.max(0, ...entries.filter(e => e.slug !== today).map(e => Number(e.data.entryNumber) || 0)) + 1

const history = projectHistory({
  repos: activity.repos.map(r => r.repo), entries, lessons, today, siteUrl: SITE_URL,
})

// Releases and brand-new repos in the window make the post a milestone.
const releases = activity.repos.flatMap(r => [
  ...(r.isNew ? [`${projectName(r.repo)} first published`] : []),
  ...(r.releases || []).map(x => `${projectName(r.repo)} ${x.tag}`),
])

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
- Ground every claim in the diffs, commit messages or project history you are given. Link commits with their URLs, and earlier posts with the exact URLs in the history. If a diff was truncated or omitted, don't guess at its contents.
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

const user = `Today is ${today}. This will be entry #${entryNumber}.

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
//
// Provider: Gemini when GEMINI_API_KEY is set, else Claude (ANTHROPIC_API_KEY).
// LEARNING_MODEL overrides the model. Output is validated against the Entry
// schema either way.

const fixture = opt('--fixture', null)
const provider = fixture ? 'fixture' : process.env.GEMINI_API_KEY ? 'gemini' : process.env.ANTHROPIC_API_KEY ? 'claude' : null

if (!provider) {
  console.error('No model API key — set the GEMINI_API_KEY (or ANTHROPIC_API_KEY) repo secret.')
  process.exit(1)
}

async function pickGeminiModels(ai) {
  const available = []
  for await (const m of await ai.models.list()) {
    const id = (m.name || '').replace(/^models\//, '')
    if (!/^gemini-\d/.test(id) || !(m.supportedActions || []).includes('generateContent')) continue
    if (/image|tts|live|audio|embed|transcribe|customtools|robotics|computer|thinking-exp|-\d{3}$/.test(id)) continue
    available.push(id)
  }
  const tier = id => (/-pro/.test(id) ? 0 : /-flash-lite/.test(id) ? 2 : /-flash/.test(id) ? 1 : 3)
  const version = id => parseFloat(id.match(/^gemini-(\d+(?:\.\d+)?)/)[1])
  const rank = (a, b) => version(b) - version(a) || /preview|exp/.test(a) - /preview|exp/.test(b)
  const best = t => available.filter(id => tier(id) === t).sort(rank)
  // No flash-lite: its posts were visibly weaker. If Pro and Flash both fail,
  // the run fails and the same commits are reviewed next time.
  const picks = [...best(0).slice(0, 2), ...best(1).slice(0, 2)]
  if (!picks.length) throw new Error(`No usable Gemini text models for this key. Available: ${available.join(', ') || 'none'}`)
  return picks
}

async function withGemini() {
  const { GoogleGenAI, ApiError } = await import('@google/genai')
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  // Ask the API which models this key can use, then try the best Pro first
  // and fall back to Flash (free-tier keys often run out of Pro quota).
  const models = process.env.LEARNING_MODEL ? [process.env.LEARNING_MODEL] : await pickGeminiModels(ai)
  console.log(`Gemini models to try: ${models.join(', ')}`)
  const attempts = models.flatMap(m => [m, m]) // each model twice: 503 "high demand" is often momentary
  for (let i = 0; i < attempts.length; i++) {
    const model = attempts[i]
    const retrySame = attempts[i + 1] === model
    try {
      const res = await ai.models.generateContent({
        model,
        contents: user,
        config: {
          systemInstruction: system,
          responseMimeType: 'application/json',
          responseJsonSchema: z.toJSONSchema(Entry),
          maxOutputTokens: 32000,
        },
      })
      const finish = res.candidates?.[0]?.finishReason
      if (!res.text) throw new Error(`Gemini returned no text (finishReason=${finish}, block=${res.promptFeedback?.blockReason})`)
      if (finish && finish !== 'STOP') throw new Error(`Gemini stopped early: ${finish}`)
      return {
        parsed: Entry.parse(JSON.parse(res.text)),
        model: res.modelVersion || model,
        usage: { in: res.usageMetadata?.promptTokenCount ?? 0, out: res.usageMetadata?.candidatesTokenCount ?? 0 },
      }
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0
      const last = i === attempts.length - 1
      if (status >= 500 && retrySame) {
        console.warn(`${model} unavailable (${status}) — retrying in 20s`)
        await new Promise(r => setTimeout(r, 20000))
        continue
      }
      if ((status === 429 || status === 404 || status >= 500) && !last) {
        if (retrySame) i++ // don't retry quota or not-found errors on the same model
        console.warn(`${model} failed (${status}: ${err.message.slice(0, 200)}) — trying next model`)
        continue
      }
      if (err instanceof ApiError && (err.status === 400 || err.status === 403) && /key/i.test(err.message)) {
        throw new Error('Gemini API key missing or invalid — check the GEMINI_API_KEY repo secret.')
      }
      throw err
    }
  }
}

async function withClaude() {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const { betaZodOutputFormat } = await import('@anthropic-ai/sdk/helpers/beta/zod')
  const client = new Anthropic()
  const res = await client.beta.messages.parse({
    model: process.env.LEARNING_MODEL || 'claude-opus-5-5',
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'high', format: betaZodOutputFormat(Entry) },
    system,
    messages: [{ role: 'user', content: user }],
  })
  if (res.stop_reason === 'refusal') throw new Error(`Model declined: ${res.stop_details?.category} — ${res.stop_details?.explanation}`)
  if (res.stop_reason === 'max_tokens' || !res.parsed_output) throw new Error(`No usable output (stop_reason=${res.stop_reason})`)
  return { parsed: res.parsed_output, model: res.model, usage: { in: res.usage.input_tokens, out: res.usage.output_tokens } }
}

let result
try {
  result = provider === 'fixture'
    ? { parsed: Entry.parse(JSON.parse(fs.readFileSync(fixture, 'utf-8'))), model: 'fixture', usage: { in: 0, out: 0 } }
    : provider === 'gemini' ? await withGemini() : await withClaude()
} catch (err) {
  console.error(err instanceof z.ZodError ? `Model output did not match the schema: ${err.message}` : err.message || err)
  process.exit(1)
}

const out = result.parsed
const response = { model: result.model }
console.log(`Model ${result.model}: ${result.usage.in} in / ${result.usage.out} out tokens`)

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
  projects: [...new Set(activity.repos.map(r => projectName(r.repo)))],
  repos: activity.repos.map(r => r.repo),
  commits: activity.commitCount,
  lessons: postLessons.map(l => l.id),
  window: activity.window,
  model: response.model,
  ...(out.openQuestions.length ? { openQuestions: out.openQuestions } : {}),
  ...(releases.length ? { milestone: true, releases } : {}),
}

// Models sometimes close a markdown link with ']' instead of ')': [x](url]
const fixLinks = text => text.replace(/\]\((https?:\/\/[^\s()\]]+)\]/g, ']($1)')
const knownSlugs = new Set(entries.map(e => e.slug))
const body = dropDeadPostLinks(fixLinks(out.bodyMarkdown.trim()), knownSlugs, SITE_URL)
const md = matter.stringify(fixLinks(`${body}${lessonSection}\n`), frontmatter)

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

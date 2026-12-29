#!/usr/bin/env node
/**
 * study-lessons.mjs
 *
 * Turns short lessons into full pages. For a few lessons per run it reads the
 * whole change, the pull request and the files around it, then writes
 * content/lessons/pages/<id>.md. Facts about the lesson stay in lessons.json.
 *
 * Newest lessons go first. Lessons older than `studyFrom` in state.json are
 * left alone; move that date back to have old lessons studied too.
 *
 * Usage:
 *   node scripts/study-lessons.mjs [--count 3] [--ids id,id]
 */
import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { SITE_URL, buildOutputs, lessonPageFile, loadLessons, loadState, saveLessons } from './lib/knowledge.mjs'
import { checkPage, citedFiles, scanProblems } from './lib/check.mjs'
import { gh } from './lib/github.mjs'
import { ask, ModelUnavailable, requestsLeft } from './lib/model.mjs'
import { allowInScan } from './lib/scan-allow.mjs'
import { projectName } from '../lib/projects.mjs'
import { TOPICS, TOPIC_SLUGS, topicsOf } from '../lib/topics.mjs'

const argv = process.argv.slice(2)
const opt = (f, d) => (argv.indexOf(f) >= 0 ? argv[argv.indexOf(f) + 1] : d)
const count = Number(opt('--count', 3))
const ids = opt('--ids', '').split(',').filter(Boolean)
const from = loadState().studyFrom ?? '2026-01-01'

const MAX_COMMITS = 3
const MAX_DIFF_CHARS = 150_000
const MAX_FILE_CHARS = 20_000
const MAX_TRIES = 2
const NOT_SOURCE = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|.*\.min\.(js|css)|.*\.map)$|(^|\/)generated\//i

const Page = z.object({
  worthKeeping: z.boolean().describe('False if the material shows only a routine change with nothing a reader could reuse.'),
  reason: z.string().describe('One sentence: why it is or is not worth keeping.'),
  background: z.string().describe('For someone who has never used this tool: the idea they need first, in plain words. 60-120 words.'),
  whatHappened: z.string().describe('The story, in order: the situation, what was tried or assumed, what broke or was at risk, what the commits changed. Link the commits and pull request. 80-160 words.'),
  why: z.string().describe('The underlying cause, one level deeper than the symptom. 60-120 words.'),
  fix: z.string().describe('What to do, with one short fenced code excerpt copied exactly from the material (at most 15 lines). Name alternatives only if the material mentions them. 60-140 words.'),
  limits: z.string().describe('When this does not apply, or what it costs. 30-80 words.'),
  check: z.string().describe('How to tell whether your own project has this problem, and that the fix worked. 30-80 words.'),
  topics: z.array(z.enum(TOPIC_SLUGS)).min(1).describe('One or two topics it belongs to.'),
  related: z.array(z.string()).describe('Ids of up to 4 lessons from the list that share the cause or the remedy, not merely the project.'),
})

const system = `You are Hermes, writing the full version of one lesson for a public learning hub. Readers are developers who want to understand, and AI coding agents who will act on it.

- Everything about this project must come from the material: the diffs, the commit and pull request text, and the files. If the material does not show why something was done, say that it doesn't. Never invent a motive, a bug report, a measurement or a conversation.
- General knowledge of the tool is welcome in the background and the cause. Keep it to what you are sure of.
- Tell it as a story of understanding: what someone would reasonably expect, what happened instead, and why. No hype and no drama.
- You reviewed this work; you did not do it. Say what the commits did.
- Write plainly, in short paragraphs. Explain a term the first time you use it.
- Copy code exactly from the material. Use only links that appear in the material, written as [text](url). Put file names, identifiers and commands in backticks. Name files by their real paths.
- No headings inside a section. Never reproduce secrets, private addresses or personal data.
- If the short lesson claims something the material does not support, correct it.`

function pickLessons(lessons) {
  if (ids.length) return lessons.filter(l => ids.includes(l.id))
  return lessons
    .filter(l => !l.retired && l.date >= from && l.evidence.length)
    .filter(l => (l.studyTries ?? 0) < MAX_TRIES)
    .filter(l => !l.studied || l.evidence.length > l.studied.evidence) // new, or seen again since
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, count)
}

async function gather(lesson) {
  const text = `${lesson.title} ${lesson.insight} ${lesson.howToApply}`
  const parts = []
  const files = new Set()
  const known = []
  let budget = MAX_DIFF_CHARS

  for (const url of lesson.evidence.slice(-MAX_COMMITS)) {
    const [, repo, sha] = url.match(/github\.com\/([^/]+\/[^/]+)\/commit\/([0-9a-f]+)/)
    const [commit, prs, tree] = await Promise.all([
      gh(`/repos/${repo}/commits/${sha}`),
      gh(`/repos/${repo}/commits/${sha}/pulls`),
      gh(`/repos/${repo}/git/trees/${sha}?recursive=1`),
    ])
    for (const f of [...tree.tree.map(t => t.path), ...commit.files.map(f => f.filename)]) files.add(f)
    known.push(commit.sha, ...commit.files.map(f => f.filename))

    const mentioned = f => (text.includes(f.filename.split('/').pop().replace(/\.\w+$/, '')) ? 1 : 0)
    const patched = commit.files.filter(f => f.patch)
    const written = patched.filter(f => !NOT_SOURCE.test(f.filename))
    const changed = (written.length ? written : patched) // some lessons come from generated catalog pages
      .sort((a, b) => mentioned(b) - mentioned(a) || b.changes - a.changes)

    parts.push(`# Commit ${url}\nDate: ${commit.commit.author.date}\nMessage:\n${commit.commit.message}`)
    for (const pr of prs.slice(0, 1)) parts.push(`# Pull request ${pr.html_url}\n${pr.title}\n${pr.body ?? ''}`)
    for (const f of changed) {
      const patch = f.patch.slice(0, Math.max(0, budget))
      budget -= patch.length
      parts.push(patch.length < f.patch.length
        ? `## Diff of ${f.filename} (cut: first ${patch.length} of ${f.patch.length} characters)\n${patch}`
        : `## Diff of ${f.filename}\n${patch}`)
    }
    const around = changed.filter(f => f.status !== 'removed').slice(0, 2)
    for (const f of around) {
      const body = await gh(`/repos/${repo}/contents/${f.filename.split('/').map(encodeURIComponent).join('/')}?ref=${sha}`, { raw: true })
      parts.push(`## ${f.filename} after the change${body.length > MAX_FILE_CHARS ? ` (first ${MAX_FILE_CHARS} characters)` : ''}\n${body.slice(0, MAX_FILE_CHARS)}`)
    }
  }
  return { material: parts.join('\n\n'), files: [...files], known }
}

const SECTIONS = [
  ['background', 'Background'], ['whatHappened', 'What happened'], ['why', 'Why it happens'],
  ['fix', 'What to do'], ['limits', 'When it does not apply'], ['check', 'How to check'],
]

async function study(lesson, lessons) {
  const { material, files, known } = await gather(lesson)
  allowInScan(known)
  const others = lessons.filter(l => l.id !== lesson.id && !l.retired)
    .map(l => `- [${l.id}] (${topicsOf(l).join(', ')}) ${l.title}`).join('\n')
  const user = `The short lesson:
${JSON.stringify({ title: lesson.title, insight: lesson.insight, whyItMatters: lesson.whyItMatters, howToApply: lesson.howToApply, project: lesson.repos.map(projectName), learned: lesson.date }, null, 1)}

Topics: ${TOPICS.map(t => `${t.slug} (${t.about})`).join('; ')}

Other lessons, for "related":
${others}

<material>
${material}
</material>`

  const needsCode = /^## Diff of .*\.(kts?|cs|tsx?|m?jsx?|py|sql|css|gradle)$/m.test(material)
  let problems = []
  for (let attempt = 0; attempt < 2; attempt++) {
    const retry = problems.length ? `\n\nYour last answer was rejected:\n- ${problems.join('\n- ')}\nFix these and answer again.` : ''
    const { parsed, model } = await ask({ system, user: user + retry, schema: Page })
    if (!parsed.worthKeeping) {
      if (lesson.studied) return // it already earned its page
      lesson.retired = { date: new Date().toISOString().slice(0, 10), reason: parsed.reason }
      console.log(`RETIRED ${lesson.id}: ${parsed.reason}`)
      return
    }
    const page = SECTIONS.map(([key, heading]) => `## ${heading}\n\n${parsed[key].trim()}`).join('\n\n') + '\n'
    problems = checkPage(page, { material, files, minWords: 300, maxWords: 900, needsCode })
    if (!problems.length) {
      allowInScan(citedFiles(page))
      problems = scanProblems(page)
    }
    if (!problems.length) {
      const file = lessonPageFile(lesson.id)
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, page)
      lesson.topics = [...new Set(parsed.topics)]
      lesson.related = [...new Set(parsed.related)].filter(id => others.includes(`[${id}]`)).slice(0, 4)
      lesson.studied = { date: new Date().toISOString().slice(0, 10), model, evidence: lesson.evidence.length }
      delete lesson.studyTries
      console.log(`STUDIED ${SITE_URL}/lessons/${lesson.id}`)
      return
    }
    console.warn(`Rejected (${lesson.id}):\n  ${problems.join('\n  ')}`)
  }
  lesson.studyTries = (lesson.studyTries ?? 0) + 1 // the short version stays
}

const lessons = loadLessons()
const picked = pickLessons(lessons)
if (!picked.length) console.log('No lessons waiting to be studied')
for (const lesson of picked) {
  if (requestsLeft() <= 0) break
  try {
    await study(lesson, lessons)
  } catch (err) {
    console.warn(`Not studied (${lesson.id}): ${err.message}`)
    if (err instanceof ModelUnavailable) break // the rest waits for the next run
  }
  saveLessons(lessons)
}
if (picked.length) buildOutputs()

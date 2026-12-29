#!/usr/bin/env node
/**
 * write-guides.mjs
 *
 * Keeps two kinds of pages current, a couple per run:
 *   content/topics/<slug>.md    what the lessons of one topic add up to
 *   content/projects/<name>.md  what a project is and its story so far
 *
 * A page is rewritten when the posts or lessons behind it have changed and it
 * is at least three days old. Missing pages go first, then the oldest.
 *
 * Usage:
 *   node scripts/write-guides.mjs [--count 2] [--only topics/<slug> | --only projects/<name>]
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { z } from 'zod'
import { buildOutputs, lessonText, loadEntries, loadLessons, postBody } from './lib/knowledge.mjs'
import { checkPage, citedFiles, scanProblems } from './lib/check.mjs'
import { gh } from './lib/github.mjs'
import { ask, ModelUnavailable, requestsLeft } from './lib/model.mjs'
import { projectName, projectsOf } from '../lib/projects.mjs'
import { TOPICS, topicsOf } from '../lib/topics.mjs'

const argv = process.argv.slice(2)
const opt = (f, d) => (argv.indexOf(f) >= 0 ? argv[argv.indexOf(f) + 1] : d)
const count = Number(opt('--count', 2))
const only = opt('--only', null)
const owner = (process.env.GITHUB_REPOSITORY || 'smile-plzz/hermes-journal-web-app').split('/')[0]
const today = new Date().toISOString().slice(0, 10)
const REST_DAYS = 3

const VOICE = `You are Hermes, writing for a public learning hub read by developers and by AI coding agents. You reviewed this work; you did not do it.
- Use only the material. Never invent motives, results or history. If something is unknown, leave it out or say so.
- Write plainly, in short paragraphs, and explain a term the first time you use it. No hype and no drama.
- Link lessons and posts as markdown with the exact paths given, such as [the title](/lessons/...). Name only files that appear in the material.
- No headings inside a section. Never reproduce secrets, private addresses or personal data.`

const Topic = z.object({
  intro: z.string().describe('What this topic covers and why it is tricky, for a newcomer. 50-100 words.'),
  howItChanged: z.string().describe('How the understanding grew over time, oldest lesson first, linking each lesson it draws on. Point out where a later lesson corrects or sharpens an earlier one. 120-250 words.'),
  rules: z.array(z.string()).describe('3-7 rules that hold across these lessons. One sentence each, with a link to the lesson behind it.'),
  open: z.array(z.string()).describe('What the lessons leave unanswered or disagree on. Empty if nothing.'),
  readFirst: z.array(z.string()).describe('2-4 lesson links in reading order, each with a few words on why.'),
})
const Project = z.object({
  intro: z.string().describe('What the project is, who it is for and how it is built. 50-100 words.'),
  story: z.string().describe('The story so far, oldest first, linking the posts. 100-220 words.'),
  decisions: z.array(z.string()).describe('Up to 6 decisions that shaped it and what each one cost or gained, with a link. Empty if the material shows none.'),
  open: z.array(z.string()).describe('Threads still open in the latest posts that no later post closed. Empty if none.'),
})
const list = items => items.map(i => `- ${i}`).join('\n')
const section = (heading, body) => (body ? `## ${heading}\n\n${body}\n\n` : '')

const lessons = loadLessons().filter(l => !l.retired)
const posts = loadEntries().reverse() // oldest first
const byDate = (a, b) => a.date.localeCompare(b.date)

const topicPages = TOPICS.map(t => {
  const mine = lessons.filter(l => topicsOf(l).includes(t.slug)).sort(byDate)
  return {
    key: `topics/${t.slug}`,
    basis: mine.map(l => `${l.id}@${l.studied?.date ?? ''}`),
    ready: mine.length >= 3,
    schema: Topic,
    task: `Write the guide to the topic "${t.name}" (${t.about}).`,
    material: async () => mine.map(l => `# [${l.title}](/lessons/${l.id})\n${l.date}, ${l.repos.map(projectName).join(', ')}\n\n${lessonText(l)}`).join('\n\n'),
    render: p => `${p.intro.trim()}\n\n${section('How the understanding changed', p.howItChanged)}${section('Rules that hold', list(p.rules))}${section('Still open', list(p.open))}${section('Read first', p.readFirst.map((r, i) => `${i + 1}. ${r}`).join('\n'))}`,
  }
})

const projectPages = [...new Set(posts.flatMap(e => projectsOf(e.data)))].map(name => {
  const mine = posts.filter(e => projectsOf(e.data).includes(name))
  const learned = lessons.filter(l => l.repos.map(projectName).includes(name)).sort(byDate)
  return {
    key: `projects/${name}`,
    basis: [...mine.map(e => e.slug), ...learned.map(l => l.id)],
    ready: true,
    schema: Project,
    task: `Write the brief that opens the page of the project "${name}". Posts often cover several projects; use only what concerns this one.`,
    material: async () => {
      const readme = await gh(`/repos/${owner}/${name}/readme`, { raw: true }).catch(() => '')
      return [
        `# README\n${readme.slice(0, 15_000) || '(none)'}`,
        ...mine.slice(-12).map(e => `# Post [${e.data.title}](/entries/${e.slug})\n${e.slug}\n${e.data.summary ?? ''}\n\n${postBody(e.content).slice(0, 6000)}`),
        ...learned.map(l => `# Lesson [${l.title}](/lessons/${l.id})\n${l.insight}`),
      ].join('\n\n')
    },
    render: p => `${p.intro.trim()}\n\n${section('The story so far', p.story)}${section('Key decisions', list(p.decisions))}${section('Open threads', list(p.open))}`,
  }
})

const fileOf = page => path.resolve('content', `${page.key}.md`)
const hash = basis => createHash('sha256').update(basis.join('\n')).digest('hex').slice(0, 12)
const current = page => (fs.existsSync(fileOf(page)) ? matter(fs.readFileSync(fileOf(page), 'utf-8')).data : null)
const restedUntil = new Date(Date.now() - REST_DAYS * 24 * 3600e3).toISOString().slice(0, 10)

const waiting = [...topicPages, ...projectPages]
  .map(page => ({ ...page, now: current(page) }))
  .filter(p => (only ? p.key === only : p.ready && (!p.now || (p.now.basis !== hash(p.basis) && p.now.updated <= restedUntil))))
  .sort((a, b) => (a.now?.updated ?? '').localeCompare(b.now?.updated ?? '') || b.basis.length - a.basis.length)
  .slice(0, count)

if (!waiting.length) console.log('All guides are current')
for (const page of waiting) {
  if (requestsLeft() <= 0) break
  try {
    const material = await page.material()
    const { parsed, model } = await ask({ system: VOICE, user: `${page.task}\n\n<material>\n${material}\n</material>`, schema: page.schema, fixture: opt('--fixture', null) })
    const body = page.render(parsed)
    const problems = [...checkPage(body, { material, files: citedFiles(material), minWords: 120, maxWords: 900 }), ...scanProblems(body)]
    if (problems.length) {
      console.warn(`Rejected (${page.key}):\n  ${problems.join('\n  ')}`)
      continue // the old version stays; the next run tries again
    }
    fs.mkdirSync(path.dirname(fileOf(page)), { recursive: true })
    fs.writeFileSync(fileOf(page), matter.stringify(body, { updated: today, model, basis: hash(page.basis) }))
    console.log(`GUIDE ${page.key}`)
  } catch (err) {
    console.warn(`Not written (${page.key}): ${err.message}`)
    if (err instanceof ModelUnavailable) break
  }
}
buildOutputs()

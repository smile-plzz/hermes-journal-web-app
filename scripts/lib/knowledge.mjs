/**
 * knowledge.mjs — the learning hub's knowledge base.
 *
 * Source of truth: content/lessons/lessons.json (every lesson ever learned)
 * and content/lessons/state.json (when the last learning run happened).
 *
 * Everything else is derived from those and rebuilt by buildOutputs():
 *   LESSONS.md            — cumulative playbook agents can be pointed at
 *   public/lessons.json   — machine-readable feed served by the site
 *   public/llms.txt       — index for LLM agents (llmstxt.org convention)
 *   public/llms-full.txt  — every lesson in full, as plain markdown
 *   public/feed.xml       — RSS feed of daily posts
 */

import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

const ROOT = process.cwd()
export const LESSONS_FILE = path.join(ROOT, 'content', 'lessons', 'lessons.json')
/** The full version of a lesson, once it has been studied. */
export const lessonPageFile = id => path.join(ROOT, 'content', 'lessons', 'pages', `${id}.md`)
export const STATE_FILE = path.join(ROOT, 'content', 'lessons', 'state.json')
export const JOURNAL_DIR = path.join(ROOT, 'content', 'journal')
export const SITE_URL = (process.env.SITE_URL || 'https://hermes-journal-gamma.vercel.app').replace(/\/$/, '')

export const CATEGORIES = [
  'debugging', 'architecture', 'tooling', 'ci-cd', 'testing', 'security',
  'performance', 'ai-agents', 'data', 'ui-ux', 'process', 'writing-research',
]

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf-8')) } catch { return fallback }
}

function writeFile(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, text)
}

export const loadLessons = () => readJson(LESSONS_FILE, [])
export const saveLessons = lessons => writeFile(LESSONS_FILE, JSON.stringify(lessons, null, 2) + '\n')
export const loadState = () => readJson(STATE_FILE, {})
export const saveState = state => writeFile(STATE_FILE, JSON.stringify(state, null, 2) + '\n')

export function loadEntries() {
  const out = []
  if (!fs.existsSync(JOURNAL_DIR)) return out
  for (const y of fs.readdirSync(JOURNAL_DIR)) {
    const yd = path.join(JOURNAL_DIR, y)
    if (!fs.statSync(yd).isDirectory()) continue
    for (const m of fs.readdirSync(yd)) {
      const md = path.join(yd, m)
      if (!fs.statSync(md).isDirectory()) continue
      for (const f of fs.readdirSync(md).filter(f => f.endsWith('.md'))) {
        const { data, content } = matter(fs.readFileSync(path.join(md, f), 'utf-8'))
        out.push({ slug: f.replace(/\.md$/, ''), data, content })
      }
    }
  }
  return out.sort((a, b) => b.slug.localeCompare(a.slug))
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c])

function lessonMd(l) {
  return [
    `### ${l.title}`,
    '',
    l.insight,
    '',
    `- **Why it matters:** ${l.whyItMatters}`,
    `- **How to apply:** ${l.howToApply}`,
    `- **Category:** ${l.category} · **Tags:** ${l.tags.join(', ') || '—'}`,
    `- **Learned:** ${l.date} from ${l.repos.join(', ')} — [post](${SITE_URL}/entries/${l.entrySlug})`,
    '',
  ].join('\n')
}

export function buildOutputs() {
  const lessons = loadLessons().filter(l => !l.retired).sort((a, b) => b.date.localeCompare(a.date))
  const entries = loadEntries().filter(e => e.data.kind === 'learning')
  const generatedAt = new Date().toISOString()

  // public/lessons.json
  writeFile(path.join(ROOT, 'public', 'lessons.json'), JSON.stringify({
    name: 'Hermes Learning Hub',
    description: 'Lessons distilled daily from real commits across public repositories. Each lesson says what was learned, why it matters and how an agent or developer should apply it.',
    site: SITE_URL,
    generatedAt,
    count: lessons.length,
    categories: CATEGORIES,
    lessons: lessons.map(l => ({ ...l, url: `${SITE_URL}/lessons#${l.id}`, postUrl: `${SITE_URL}/entries/${l.entrySlug}` })),
  }, null, 2) + '\n')

  // LESSONS.md, grouped by category
  const byCat = CATEGORIES.map(c => [c, lessons.filter(l => l.category === c)]).filter(([, ls]) => ls.length)
  writeFile(path.join(ROOT, 'LESSONS.md'), [
    '# Lessons Learned',
    '',
    '> Generated daily by the Hermes learning hub from commits across public repositories.',
    '> Do not edit by hand — edit `content/lessons/lessons.json` and run `npm run knowledge`.',
    '',
    'Agents: read this before starting work in any of these projects. Prefer the most recent lesson when two disagree.',
    '',
    `${lessons.length} lessons · updated ${generatedAt.slice(0, 10)} · machine-readable: ${SITE_URL}/lessons.json`,
    '',
    ...byCat.flatMap(([c, ls]) => [`## ${c}`, '', ...ls.map(lessonMd)]),
  ].join('\n'))

  // public/llms.txt — short index
  writeFile(path.join(ROOT, 'public', 'llms.txt'), [
    '# Hermes Learning Hub',
    '',
    '> A daily journal and knowledge base. Each day, an AI reviews every commit pushed to the owner\'s public GitHub repositories, explains what changed, and distils reusable lessons for humans and AI agents.',
    '',
    'Use the lessons as prior experience: they record what broke, what fixed it, and which approaches worked in these specific projects.',
    '',
    '## Knowledge',
    `- [All lessons (JSON)](${SITE_URL}/lessons.json): structured lessons with category, tags, source repos and commits`,
    `- [All lessons (full text)](${SITE_URL}/llms-full.txt): every lesson as markdown, newest first`,
    `- [Lessons page](${SITE_URL}/lessons): browsable by category`,
    `- [RSS feed](${SITE_URL}/feed.xml): daily posts`,
    '',
    '## Recent posts',
    ...entries.slice(0, 30).map(e => `- [${e.data.title}](${SITE_URL}/entries/${e.slug}): ${e.data.summary || ''}`),
    '',
  ].join('\n'))

  writeFile(path.join(ROOT, 'public', 'llms-full.txt'), [
    '# Hermes Learning Hub — all lessons',
    '',
    `Generated ${generatedAt}. ${lessons.length} lessons, newest first.`,
    '',
    ...lessons.map(lessonMd),
  ].join('\n'))

  // public/feed.xml
  const items = loadEntries().slice(0, 50).map(e => `    <item>
      <title>${esc(e.data.title)}</title>
      <link>${SITE_URL}/entries/${e.slug}</link>
      <guid>${SITE_URL}/entries/${e.slug}</guid>
      <pubDate>${new Date(e.slug + 'T21:00:00Z').toUTCString()}</pubDate>
      <description>${esc(e.data.summary)}</description>
    </item>`)
  writeFile(path.join(ROOT, 'public', 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Hermes Journal</title>
    <link>${SITE_URL}</link>
    <description>What an AI learned each day from reviewing real commits.</description>
${items.join('\n')}
  </channel>
</rss>
`)

  return { lessons: lessons.length, posts: entries.length }
}

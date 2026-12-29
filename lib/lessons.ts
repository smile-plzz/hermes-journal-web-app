import fs from 'fs'
import path from 'path'
import { Marked } from 'marked'
import { projectName } from './projects.mjs'
import { topicsOf } from './topics.mjs'

const DIR = path.join(process.cwd(), 'content', 'lessons')
// Underscores belong to names here (._photo.HEIC, snake_case); only * makes italics.
const marked = new Marked({
  tokenizer: {
    emStrong(src) {
      return src.startsWith('_') ? undefined : false // false: use the default rule
    },
  },
})

export interface Lesson {
  id: string
  date: string
  entrySlug: string
  title: string
  insight: string
  whyItMatters: string
  howToApply: string
  category: string
  tags: string[]
  topics: string[]
  projects: string[]
  evidence: string[]
  related?: string[]
  seen?: number
  lastSeen?: string
  studied?: { date: string; model: string }
}

/** Newest first, without retired ones. */
export function getAllLessons(): Lesson[] {
  const file = path.join(DIR, 'lessons.json')
  if (!fs.existsSync(file)) return []
  const stored: (Lesson & { repos: string[]; retired?: object })[] = JSON.parse(fs.readFileSync(file, 'utf-8'))
  return stored
    .filter(l => !l.retired)
    .map(l => ({ ...l, topics: topicsOf(l), projects: [...new Set(l.repos.map(projectName))] }))
    .sort((a, b) => (b.lastSeen ?? b.date).localeCompare(a.lastSeen ?? a.date))
}

export function getLessonsByIds(ids: string[]): Lesson[] {
  const all = getAllLessons()
  return ids.map(id => all.find(l => l.id === id)).filter((l): l is Lesson => !!l)
}

/** The studied page as markdown, or null while only the short version exists. */
export function getLessonPage(id: string): string | null {
  const file = path.join(DIR, 'pages', `${id}.md`)
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : null
}

export const toHtml = (markdown: string) => marked.parse(markdown) as string

import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { Marked } from 'marked'
import { projectsOf } from './projects.mjs'

const CONTENT_DIR = path.join(process.cwd(), 'content', 'journal')
const MILESTONES_FILE = path.join(process.cwd(), 'content', 'milestones.json')
const marked = new Marked()

export interface JournalEntry {
  slug: string
  date: string
  entryNumber: number
  title: string
  summary: string
  tags: string[]
  projects: string[]
  releases: string[]
  milestone: boolean
  lessonIds: string[]
  content: string
  html: string
}

export interface Project {
  name: string
  /** Oldest first: a project reads as a story. */
  entries: JournalEntry[]
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : [])

/** Releases of past posts, backfilled by scripts/backfill-milestones.mjs. */
function backfilledReleases(): Record<string, string[]> {
  return fs.existsSync(MILESTONES_FILE) ? JSON.parse(fs.readFileSync(MILESTONES_FILE, 'utf-8')) : {}
}

/** Newest first. */
export function getAllEntriesSync(): JournalEntry[] {
  const results: JournalEntry[] = []
  if (!fs.existsSync(CONTENT_DIR)) return results
  const backfilled = backfilledReleases()

  const dirs = (dir: string) =>
    fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => path.join(dir, d.name))

  for (const monthDir of dirs(CONTENT_DIR).flatMap(dirs)) {
    for (const file of fs.readdirSync(monthDir).filter(f => f.endsWith('.md'))) {
      const slug = file.replace(/\.md$/, '')
      const { data, content } = matter(fs.readFileSync(path.join(monthDir, file), 'utf-8'))
      const releases = data.releases ? strings(data.releases) : backfilled[slug] ?? []

      results.push({
        slug,
        date: slug,
        entryNumber: data.entryNumber ?? 0,
        title: data.title ?? '',
        summary: data.summary ?? '',
        tags: strings(data.tags),
        projects: projectsOf(data),
        releases,
        milestone: data.milestone === true || releases.length > 0,
        lessonIds: strings(data.lessons),
        content,
        html: marked.parse(content) as string,
      })
    }
  }

  return results.sort((a, b) => b.slug.localeCompare(a.slug))
}

/** Most recently active first. */
export function getProjects(): Project[] {
  const byName = new Map<string, JournalEntry[]>()
  for (const entry of getAllEntriesSync()) {
    for (const name of entry.projects) {
      byName.set(name, [entry, ...(byName.get(name) ?? [])])
    }
  }
  const latest = (p: Project) => p.entries[p.entries.length - 1].slug
  return [...byName]
    .map(([name, entries]) => ({ name, entries }))
    .sort((a, b) => latest(b).localeCompare(latest(a)) || b.entries.length - a.entries.length)
}

export function formatDate(slug: string, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }): string {
  return new Date(`${slug}T00:00:00`).toLocaleDateString('en-US', options)
}

export function searchEntries(query: string): JournalEntry[] {
  if (!query.trim()) return []
  const q = query.toLowerCase()
  return getAllEntriesSync().filter(e =>
    [e.title, e.summary, e.content, ...e.tags, ...e.projects].some(t => t.toLowerCase().includes(q)),
  )
}

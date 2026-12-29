import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'

/** A topic guide or project brief, or null until one has been written. */
export function getGuide(kind: 'topics' | 'projects', name: string): { markdown: string; updated: string } | null {
  const file = path.join(process.cwd(), 'content', kind, `${name}.md`)
  if (!fs.existsSync(file)) return null
  const { data, content } = matter(fs.readFileSync(file, 'utf-8'))
  return { markdown: content, updated: String(data.updated) }
}

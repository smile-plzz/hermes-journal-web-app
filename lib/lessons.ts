import fs from 'fs'
import path from 'path'

const LESSONS_FILE = path.join(process.cwd(), 'content', 'lessons', 'lessons.json')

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
  repos: string[]
  evidence: string[]
  seen?: number
  lastSeen?: string
  topics?: string[]
  related?: string[]
  studied?: { date: string; model: string }
  retired?: { date: string; reason: string }
}

export function getAllLessons(): Lesson[] {
  if (!fs.existsSync(LESSONS_FILE)) return []
  const lessons: Lesson[] = JSON.parse(fs.readFileSync(LESSONS_FILE, 'utf-8'))
  return lessons.filter(l => !l.retired).sort((a, b) => (b.lastSeen ?? b.date).localeCompare(a.lastSeen ?? a.date))
}

export function getLessonsByIds(ids: string[]): Lesson[] {
  const all = getAllLessons()
  return ids.map(id => all.find(l => l.id === id)).filter((l): l is Lesson => !!l)
}

import { getGuide } from './guides'
import { getAllEntriesSync, getProjects } from './journal'
import { getAllLessons, getLessonPage } from './lessons'
import { TOPICS } from './topics.mjs'

export interface SearchResult {
  kind: 'Topic' | 'Project' | 'Lesson' | 'Post'
  url: string
  title: string
  summary: string
  date?: string
}

/** Every word must appear somewhere; matches in the title come first. */
export function search(query: string): SearchResult[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []

  const items: (SearchResult & { text: string })[] = [
    ...TOPICS.map(t => ({ kind: 'Topic' as const, url: `/topics/${t.slug}`, title: t.name, summary: t.about, text: getGuide('topics', t.slug)?.markdown ?? '' })),
    ...getProjects().map(p => ({ kind: 'Project' as const, url: `/projects/${p.name}`, title: p.name, summary: `${p.entries.length} posts`, text: getGuide('projects', p.name)?.markdown ?? '' })),
    ...getAllLessons().map(l => ({ kind: 'Lesson' as const, url: `/lessons/${l.id}`, title: l.title, summary: l.insight, date: l.date, text: [l.howToApply, ...l.tags, ...l.projects, getLessonPage(l.id) ?? ''].join(' ') })),
    ...getAllEntriesSync().map(e => ({ kind: 'Post' as const, url: `/entries/${e.slug}`, title: e.title, summary: e.summary, date: e.date, text: [e.slug, e.content, ...e.tags, ...e.projects].join(' ') })),
  ]
  const inTitle = (i: SearchResult) => words.every(w => i.title.toLowerCase().includes(w))
  return items
    .filter(i => { const all = `${i.title} ${i.summary} ${i.text}`.toLowerCase(); return words.every(w => all.includes(w)) })
    .sort((a, b) => Number(inTitle(b)) - Number(inTitle(a)))
    .map(({ text: _text, ...result }) => result)
}

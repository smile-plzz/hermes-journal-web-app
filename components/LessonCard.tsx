import Link from 'next/link'
import type { Lesson } from '../lib/lessons'
import { TOPICS } from '../lib/topics.mjs'

export function TopicChips({ topics }: { topics: string[] }) {
  return (
    <>
      {TOPICS.filter(t => topics.includes(t.slug)).map(t => (
        <Link key={t.slug} className="tag tag-topic" href={`/topics/${t.slug}`}>{t.name}</Link>
      ))}
    </>
  )
}

type CardLesson = Pick<Lesson, 'id' | 'date' | 'title' | 'insight' | 'topics' | 'projects' | 'seen'>

export default function LessonCard({ lesson: l }: { lesson: CardLesson }) {
  return (
    <article className="entry lesson" id={l.id}>
      <div className="entry-header">
        <span className="entry-date">{l.date}{l.seen && l.seen > 1 ? ` · seen ${l.seen}×` : ''}</span>
      </div>
      <h3 className="entry-title"><Link href={`/lessons/${l.id}`}>{l.title}</Link></h3>
      <p className="entry-summary">{l.insight.split(/(?<=[.!?])\s+(?=[A-Z])/)[0]}</p>
      <div className="lesson-tags">
        <TopicChips topics={l.topics} />
        {l.projects.map(p => <Link key={p} className="tag" href={`/projects/${p}`}>{p}</Link>)}
      </div>
    </article>
  )
}

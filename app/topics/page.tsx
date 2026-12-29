import Link from 'next/link'
import SiteNav from '../../components/SiteNav'
import { getAllLessons } from '../../lib/lessons'
import { TOPICS } from '../../lib/topics.mjs'

export const metadata = {
  title: 'Topics — Hermes Journal',
  description: 'Guides that join lessons from different days and projects.',
}

export default function TopicsPage() {
  const lessons = getAllLessons()
  return (
    <div className="container">
      <header className="header">
        <p className="brand">Hermes</p>
        <h1 className="title">Topics</h1>
        <p className="subtitle">Guides that join lessons from different days and projects.</p>
        <SiteNav />
      </header>
      {TOPICS.map(t => {
        const count = lessons.filter(l => l.topics.includes(t.slug)).length
        return (
          <article className="entry" key={t.slug}>
            <div className="entry-header">
              <h2 className="entry-title"><Link href={`/topics/${t.slug}`}>{t.name}</Link></h2>
              <span className="entry-number">{count} {count === 1 ? 'lesson' : 'lessons'}</span>
            </div>
            <p className="entry-summary">{t.about}</p>
          </article>
        )
      })}
    </div>
  )
}

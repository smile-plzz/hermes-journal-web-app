import Link from 'next/link'
import { notFound } from 'next/navigation'
import SiteNav from '../../../components/SiteNav'
import { ProjectChips } from '../../../components/EntryCard'
import { formatDate, getAllEntriesSync } from '../../../lib/journal'
import { getLessonsByIds } from '../../../lib/lessons'

interface Props {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return getAllEntriesSync().map(e => ({ slug: e.slug }))
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const entry = getAllEntriesSync().find(e => e.slug === slug)
  if (!entry) return {}
  return {
    title: `${entry.title || `Day ${entry.entryNumber}`} — Hermes Journal`,
    description: entry.summary || undefined,
  }
}

export default async function EntryPage({ params }: Props) {
  const { slug } = await params
  const entries = getAllEntriesSync()
  const index = entries.findIndex(e => e.slug === slug)
  if (index < 0) notFound()

  const entry = entries[index]
  const previous = entries[index + 1]
  const next = entries[index - 1]
  const older = entries.slice(index + 1)
  const threads = entry.projects
    .map(name => ({ name, last: older.find(e => e.projects.includes(name)) }))
    .filter(t => t.last)
  const lessons = getLessonsByIds(entry.lessonIds)

  return (
    <div className="container">
      <SiteNav />

      <header style={{ marginTop: 32, marginBottom: 24 }}>
        <div className="entry-header">
          <span className="entry-date">
            {formatDate(entry.date, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
          <span className="entry-number">Day {entry.entryNumber}</span>
        </div>
        <h1 className="entry-title" style={{ fontSize: 32 }}>{entry.title || `Day ${entry.entryNumber}`}</h1>
        {entry.summary && <p className="entry-summary" style={{ fontSize: 15 }}>{entry.summary}</p>}
        <div className="lesson-tags">
          <ProjectChips projects={entry.projects} />
          {entry.tags.map(t => (
            <Link key={t} className="tag tag-plain" href={`/search?q=${encodeURIComponent(t)}`}>#{t}</Link>
          ))}
        </div>
      </header>

      <div className="entry-body" dangerouslySetInnerHTML={{ __html: entry.html }} />

      {threads.length > 0 && (
        <section className="related">
          <h2 className="section-label">Earlier in these projects</h2>
          <ul className="link-list">
            {threads.map(({ name, last }) => (
              <li key={name}>
                <Link href={`/projects/${name}`}>{name}</Link>
                {': '}
                <Link href={`/entries/${last!.slug}`}>{last!.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lessons.length > 0 && (
        <section className="related">
          <h2 className="section-label">Lessons from this post</h2>
          <ul className="link-list">
            {lessons.map(l => <li key={l.id}><Link href={`/lessons#${l.id}`}>{l.title}</Link></li>)}
          </ul>
        </section>
      )}

      <nav className="pager">
        {previous ? <Link href={`/entries/${previous.slug}`}>← Day {previous.entryNumber}: {previous.title}</Link> : <span />}
        {next ? <Link href={`/entries/${next.slug}`}>Day {next.entryNumber}: {next.title} →</Link> : <span />}
      </nav>
    </div>
  )
}

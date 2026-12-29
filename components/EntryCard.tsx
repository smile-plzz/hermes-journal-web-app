import Link from 'next/link'
import { formatDate, type JournalEntry } from '../lib/journal'

export function ProjectChips({ projects }: { projects: string[] }) {
  return (
    <>
      {projects.map(p => (
        <Link key={p} className="tag" href={`/projects/${p}`}>{p}</Link>
      ))}
    </>
  )
}

export default function EntryCard({ entry }: { entry: JournalEntry }) {
  return (
    <article className="entry">
      <div className="entry-header">
        <span className="entry-date">{formatDate(entry.date)}</span>
        <span className="entry-number">Day {entry.entryNumber}</span>
      </div>
      <h3 className="entry-title">
        <Link href={`/entries/${entry.slug}`}>{entry.title || `Day ${entry.entryNumber}`}</Link>
      </h3>
      <p className="entry-summary">{entry.summary}</p>
      <div className="lesson-tags">
        <ProjectChips projects={entry.projects} />
        <Link className="entry-read" href={`/entries/${entry.slug}`}>Read entry →</Link>
      </div>
    </article>
  )
}

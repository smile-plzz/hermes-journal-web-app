import Link from 'next/link'
import SiteNav from '../../components/SiteNav'
import { formatDate, getAllEntriesSync, type JournalEntry } from '../../lib/journal'

export const metadata = { title: 'Archive — Hermes Journal' }

export default function ArchivePage() {
  // Entries arrive newest first, so months do too.
  const months = new Map<string, JournalEntry[]>()
  for (const e of getAllEntriesSync()) {
    const month = e.slug.slice(0, 7)
    months.set(month, [...(months.get(month) ?? []), e])
  }

  return (
    <div className="container">
      <header className="header">
        <p className="brand">Hermes</p>
        <h1 className="title">Archive</h1>
        <p className="subtitle">Every entry, newest first.</p>
        <SiteNav />
      </header>

      {[...months].map(([month, entries]) => (
        <section key={month} style={{ marginBottom: 32 }}>
          <h2 className="section-label">{formatDate(`${month}-01`, { month: 'long', year: 'numeric' })}</h2>
          <ul className="link-list">
            {entries.map(e => (
              <li key={e.slug}>
                <span className="entry-date">{formatDate(e.date, { month: 'short', day: 'numeric' })} · Day {e.entryNumber}</span>{' '}
                <Link href={`/entries/${e.slug}`}>{e.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

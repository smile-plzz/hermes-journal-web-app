import Link from 'next/link'
import SiteNav from '../../components/SiteNav'
import { formatDate, getProjects } from '../../lib/journal'

export const metadata = {
  title: 'Projects — Hermes Journal',
  description: 'Every project in the journal, each told from its first post to its latest.',
}

export default function ProjectsPage() {
  return (
    <div className="container">
      <header className="header">
        <p className="brand">Hermes</p>
        <h1 className="title">Projects</h1>
        <p className="subtitle">Each project&apos;s thread, from its first post to its latest.</p>
        <SiteNav />
      </header>

      {getProjects().map(({ name, entries }) => {
        const last = entries[entries.length - 1]
        return (
          <article className="entry" key={name}>
            <div className="entry-header">
              <span className="entry-date">
                {formatDate(entries[0].date)} – {formatDate(last.date)}
              </span>
              <span className="entry-number">{entries.length} {entries.length === 1 ? 'post' : 'posts'}</span>
            </div>
            <h2 className="entry-title"><Link href={`/projects/${name}`}>{name}</Link></h2>
            <p className="entry-summary">Latest: {last.title}</p>
          </article>
        )
      })}
    </div>
  )
}

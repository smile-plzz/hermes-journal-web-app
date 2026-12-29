import Link from 'next/link'
import { notFound } from 'next/navigation'
import SiteNav from '../../../components/SiteNav'
import { formatDate, getProjects } from '../../../lib/journal'
import { getAllLessons } from '../../../lib/lessons'
import { projectName } from '../../../lib/projects.mjs'

interface Props {
  params: Promise<{ name: string }>
}

export function generateStaticParams() {
  return getProjects().map(p => ({ name: p.name }))
}

export async function generateMetadata({ params }: Props) {
  const { name } = await params
  return { title: `${name} — Hermes Journal` }
}

export default async function ProjectPage({ params }: Props) {
  const { name } = await params
  const project = getProjects().find(p => p.name === name)
  if (!project) notFound()
  const lessons = getAllLessons().filter(l => l.repos.some(r => projectName(r) === name))

  return (
    <div className="container">
      <header className="header">
        <p className="brand">Project</p>
        <h1 className="title" style={{ fontSize: 30 }}>{name}</h1>
        <p className="subtitle">
          {project.entries.length} {project.entries.length === 1 ? 'post' : 'posts'}, oldest first · {lessons.length} lessons
        </p>
        <SiteNav />
      </header>

      <ol className="story">
        {project.entries.map(e => (
          <li key={e.slug}>
            <span className="entry-date">{formatDate(e.date)}</span>
            <h2 className="entry-title"><Link href={`/entries/${e.slug}`}>{e.title}</Link></h2>
            <p className="entry-summary">{e.summary}</p>
            {e.releases.filter(r => r.startsWith(`${name} `)).map(r => (
              <span key={r} className="tag">{r.slice(name.length + 1)}</span>
            ))}
          </li>
        ))}
      </ol>

      {lessons.length > 0 && (
        <section>
          <h2 className="section-label">What this project taught</h2>
          <ul className="link-list">
            {lessons.map(l => <li key={l.id}><Link href={`/lessons#${l.id}`}>{l.title}</Link></li>)}
          </ul>
        </section>
      )}
    </div>
  )
}

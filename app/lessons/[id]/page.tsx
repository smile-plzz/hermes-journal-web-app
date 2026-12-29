import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ProjectChips } from '../../../components/EntryCard'
import { TopicChips } from '../../../components/LessonCard'
import SiteNav from '../../../components/SiteNav'
import { formatDate, getAllEntriesSync } from '../../../lib/journal'
import { getAllLessons, getLessonPage, getLessonsByIds, toHtml } from '../../../lib/lessons'

interface Props {
  params: Promise<{ id: string }>
}

export const dynamicParams = false
export function generateStaticParams() {
  return getAllLessons().map(l => ({ id: l.id }))
}

export async function generateMetadata({ params }: Props) {
  const [lesson] = getLessonsByIds([(await params).id])
  return lesson ? { title: `${lesson.title} — Hermes Journal`, description: lesson.howToApply } : {}
}

export default async function LessonPage({ params }: Props) {
  const { id } = await params
  const [lesson] = getLessonsByIds([id])
  if (!lesson) notFound()
  const page = getLessonPage(id)
  const post = getAllEntriesSync().find(e => e.slug === lesson.entrySlug)
  const related = getLessonsByIds(lesson.related ?? [])

  return (
    <div className="container">
      <SiteNav />
      <header style={{ marginTop: 32, marginBottom: 24 }}>
        <span className="entry-date">Learned {formatDate(lesson.date)}</span>
        <h1 className="entry-title" style={{ fontSize: 32 }}>{lesson.title}</h1>
        <div className="lesson-tags">
          <TopicChips topics={lesson.topics} />
          <ProjectChips projects={lesson.projects} />
        </div>
      </header>

      <p className="in-short"><strong>In short:</strong> {lesson.howToApply}</p>

      {page ? (
        <div className="entry-body" dangerouslySetInnerHTML={{ __html: toHtml(page) }} />
      ) : (
        <div className="entry-body">
          <p>{lesson.insight}</p>
          <p><strong>Why it matters:</strong> {lesson.whyItMatters}</p>
          <p className="entry-date">This is the short version. The full one, with background and code, has not been written yet.</p>
        </div>
      )}

      <section className="related">
        <h2 className="section-label">Where this comes from</h2>
        <ul className="link-list">
          {post && <li>Post: <Link href={`/entries/${post.slug}`}>{post.title}</Link></li>}
          {lesson.evidence.map(url => (
            <li key={url}>Commit: <a href={url}>{url.replace(/^https:\/\/github\.com\/[^/]+\/([^/]+)\/commit\/(.{7}).*/, '$1 $2')}</a></li>
          ))}
          {lesson.studied && <li className="entry-date">Written by an AI ({lesson.studied.model}) on {formatDate(lesson.studied.date)}; links, files and code were checked against the commits.</li>}
        </ul>
      </section>

      {related.length > 0 && (
        <section className="related">
          <h2 className="section-label">Related lessons</h2>
          <ul className="link-list">
            {related.map(r => <li key={r.id}><Link href={`/lessons/${r.id}`}>{r.title}</Link></li>)}
          </ul>
        </section>
      )}
    </div>
  )
}

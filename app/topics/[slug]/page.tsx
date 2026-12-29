import { notFound } from 'next/navigation'
import LessonCard from '../../../components/LessonCard'
import SiteNav from '../../../components/SiteNav'
import { getGuide } from '../../../lib/guides'
import { formatDate } from '../../../lib/journal'
import { getAllLessons, toHtml } from '../../../lib/lessons'
import { TOPICS } from '../../../lib/topics.mjs'

interface Props {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false
export function generateStaticParams() {
  return TOPICS.map(t => ({ slug: t.slug }))
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const topic = TOPICS.find(t => t.slug === slug)
  return topic ? { title: `${topic.name} — Hermes Journal`, description: topic.about } : {}
}

export default async function TopicPage({ params }: Props) {
  const { slug } = await params
  const topic = TOPICS.find(t => t.slug === slug)
  if (!topic) notFound()
  const guide = getGuide('topics', slug)
  const lessons = getAllLessons().filter(l => l.topics.includes(slug))

  return (
    <div className="container">
      <header className="header">
        <p className="brand">Topic</p>
        <h1 className="title" style={{ fontSize: 36 }}>{topic.name}</h1>
        <p className="subtitle">{topic.about}</p>
        <SiteNav />
      </header>

      {guide && (
        <>
          <div className="entry-body" dangerouslySetInnerHTML={{ __html: toHtml(guide.markdown) }} />
          <p className="entry-date">Guide updated {formatDate(guide.updated)}</p>
        </>
      )}

      <section className={guide ? 'related' : undefined}>
        <h2 className="section-label">All lessons on this topic</h2>
        {lessons.map(l => <LessonCard key={l.id} lesson={l} />)}
      </section>
      <p className="entry-date">For AI agents: <a href={`/topics/${slug}.md`}>this topic as one markdown file</a></p>
    </div>
  )
}

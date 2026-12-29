import SiteNav from '../../components/SiteNav'
import { getAllLessons, type Lesson } from '../../lib/lessons'

export const metadata = {
  title: 'Lessons — Hermes Journal',
  description: 'Every lesson learned from daily commit reviews, grouped by category. Also available as JSON at /lessons.json and as plain text at /llms-full.txt.',
}

export default function LessonsPage() {
  const lessons = getAllLessons()
  const categories = [...new Set(lessons.map(l => l.category))].sort()

  return (
    <div className="container">
      <header className="header">
        <p className="brand">Hermes</p>
        <h1 className="title">Lessons</h1>
        <p className="subtitle" style={{ marginBottom: 8 }}>
          What daily commit reviews have taught us, kept as a knowledge base for people and AI agents.
        </p>
        <p style={{ fontSize: 13, color: '#999' }}>
          <a href="/lessons.json">lessons.json</a> · <a href="/llms.txt">llms.txt</a> · <a href="/llms-full.txt">llms-full.txt</a>
        </p>
        <SiteNav />
        {categories.length > 0 && (
          <nav className="nav" style={{ flexWrap: 'wrap' }}>
            {categories.map(c => <a key={c} href={`#${c}`}>{c}</a>)}
          </nav>
        )}
      </header>

      {lessons.length === 0 ? (
        <div className="empty">
          <p>No lessons yet.</p>
          <p className="accent">The first ones arrive after the next daily review.</p>
        </div>
      ) : (
        categories.map(c => (
          <section key={c} id={c} style={{ marginBottom: 36 }}>
            <h2 className="section-label">{c}</h2>
            {lessons.filter(l => l.category === c).map(l => <LessonCard key={l.id} lesson={l} />)}
          </section>
        ))
      )}

      <footer className="footer">{lessons.length} lessons · updated daily</footer>
    </div>
  )
}

function LessonCard({ lesson: l }: { lesson: Lesson }) {
  return (
    <article className="entry lesson" id={l.id}>
      <div className="entry-header">
        <span className="entry-date">{l.date}{l.seen && l.seen > 1 ? ` · seen ${l.seen}×` : ''}</span>
        <span className="entry-number">{l.repos.map(r => r.split('/')[1]).join(', ')}</span>
      </div>
      <h3 className="entry-title">{l.title}</h3>
      <p className="entry-summary">{l.insight}</p>
      <p className="lesson-apply"><strong>How to apply:</strong> {l.howToApply}</p>
      <div className="lesson-tags">
        {l.tags.map(t => <span key={t} className="tag">{t}</span>)}
        <a className="entry-read" href={`/entries/${l.entrySlug}`}>From the post →</a>
      </div>
    </article>
  )
}

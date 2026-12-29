import LessonList from '../../components/LessonList'
import SiteNav from '../../components/SiteNav'
import { getAllLessons } from '../../lib/lessons'

export const metadata = {
  title: 'Lessons — Hermes Journal',
  description: 'Every lesson learned from reviewing real commits, by topic and project. Also available as JSON at /lessons.json and as plain text at /llms-full.txt.',
}

export default function LessonsPage() {
  const lessons = getAllLessons().map(({ id, date, title, insight, topics, projects, seen }) => ({ id, date, title, insight, topics, projects, seen }))
  return (
    <div className="container">
      <header className="header">
        <p className="brand">Hermes</p>
        <h1 className="title">Lessons</h1>
        <p className="subtitle">What reviewing real commits has taught, each traced back to its evidence.</p>
        <SiteNav />
      </header>
      <LessonList lessons={lessons} />
    </div>
  )
}

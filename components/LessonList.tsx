'use client'
import { useState } from 'react'
import type { Lesson } from '../lib/lessons'
import { TOPICS } from '../lib/topics.mjs'
import LessonCard from './LessonCard'

type Item = Pick<Lesson, 'id' | 'date' | 'title' | 'insight' | 'topics' | 'projects' | 'seen'>

export default function LessonList({ lessons }: { lessons: Item[] }) {
  const [topic, setTopic] = useState('')
  const [project, setProject] = useState('')
  const projects = [...new Set(lessons.flatMap(l => l.projects))].sort()
  const shown = lessons.filter(l => (!topic || l.topics.includes(topic)) && (!project || l.projects.includes(project)))

  return (
    <>
      <div className="filters">
        <label>Topic{' '}
          <select value={topic} onChange={e => setTopic(e.target.value)}>
            <option value="">All</option>
            {TOPICS.map(t => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
        </label>
        <label>Project{' '}
          <select value={project} onChange={e => setProject(e.target.value)}>
            <option value="">All</option>
            {projects.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <span className="entry-date" role="status">{shown.length} of {lessons.length}</span>
      </div>
      {shown.map(l => <LessonCard key={l.id} lesson={l} />)}
      {!shown.length && <p className="search-empty">No lesson matches both filters.</p>}
    </>
  )
}

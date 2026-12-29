/**
 * context.mjs — what the writer needs to remember: for each project touched
 * today, its recent posts, the questions they left open and its lessons.
 */
import { projectName, projectsOf } from '../../lib/projects.mjs'

const POSTS_PER_PROJECT = 3
const LESSONS_PER_PROJECT = 10

export function openQuestionsOf({ data, content }) {
  if (Array.isArray(data.openQuestions) && data.openQuestions.length) {
    return data.openQuestions.map(q => `- ${q}`).join('\n')
  }
  const section = content.split(/^## +/m).find(s => /^(open questions|next steps|what.s next)/i.test(s))
  return section ? section.slice(section.indexOf('\n') + 1).trim() : ''
}

/** `entries` must be newest first. */
export function projectHistory({ repos, entries, lessons, today, siteUrl }) {
  return repos.map(repo => {
    const project = projectName(repo)
    return {
      project,
      earlierPosts: entries
        .filter(e => e.slug < today && projectsOf(e.data).includes(project))
        .slice(0, POSTS_PER_PROJECT)
        .map(e => ({
          date: e.slug,
          url: `${siteUrl}/entries/${e.slug}`,
          title: e.data.title,
          summary: e.data.summary,
          openQuestions: openQuestionsOf(e),
        })),
      lessons: lessons
        .filter(l => l.repos.map(projectName).includes(project))
        .sort((a, b) => (b.lastSeen ?? b.date).localeCompare(a.lastSeen ?? a.date))
        .slice(0, LESSONS_PER_PROJECT)
        .map(l => ({ id: l.id, title: l.title, insight: l.insight, howToApply: l.howToApply })),
    }
  })
}

/** Unlink references to posts that don't exist, so no callback is invented. */
export function dropDeadPostLinks(markdown, slugs, siteUrl) {
  return markdown.replace(/\[([^\]]+)\]\(([^()\s]+)\)/g, (link, text, url) => {
    const path = url.startsWith(siteUrl) ? url.slice(siteUrl.length) : url
    const m = path.match(/^\/entries\/([^/#?]+)/)
    return m && !slugs.has(m[1]) ? text : link
  })
}

/**
 * An update may reword a post but not lose what it reported: paragraphs whose
 * commits or pull requests are missing from the new version are carried over at the end.
 */
export function keepPublished(before, after) {
  const linksIn = text => [...text.matchAll(/\]\((https?:[^)\s]+\/(?:commit|pull)\/\w+)\)/g)].map(m => m[1])
  const kept = new Set(linksIn(after))
  const lost = before.split(/\r?\n(?:\r?\n)+/).filter(block => linksIn(block).some(url => !kept.has(url)))
  return lost.length ? `${after}\n\n## Also today\n\n${lost.join('\n\n')}` : after
}

// One name per project. Posts have used both `owner/repo` and short names.
// Renamed repos (confirmed by GitHub's redirect), so their threads stay whole.
const ALIASES = {
  'hermes-journal': 'hermes-journal-web-app',
  'behind-the-high': 'behind-the-high-paper',
  'politics-of-remembering-1971': 'politics-of-remembering-1971-paper',
  'bangladesh-mountain-geopolitics': 'bangladesh-mountain-geopolitics-paper',
}

export function projectName(value) {
  const short = String(value).split('/').pop().trim()
  return ALIASES[short] ?? short
}

/** Projects of a post: from `repos` when present, else the older `projects` list. */
export function projectsOf(data) {
  const source = Array.isArray(data.repos) && data.repos.length ? data.repos : data.projects
  return Array.isArray(source) ? [...new Set(source.map(projectName))] : []
}

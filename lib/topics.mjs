import seed from '../content/lessons/topics-seed.json' with { type: 'json' }

// The hub's topics. Keep the list short: a topic earns its place by joining
// lessons from several days or projects.
export const TOPICS = [
  { slug: 'android-tv', name: 'Android TV', about: 'Remote-control focus, navigation and playback in Jetpack Compose' },
  { slug: 'windows-desktop', name: 'Windows desktop', about: 'WinUI, .NET and the Windows features desktop apps depend on' },
  { slug: 'nextjs-react', name: 'Next.js and React', about: 'Rendering, routing and keeping pages light' },
  { slug: 'research-evidence', name: 'Research evidence', about: 'Sources, citations and claims that hold up' },
  { slug: 'maps-routes', name: 'Maps and routes', about: 'Coordinates, map markers, tracks and map video' },
  { slug: 'automation', name: 'Automation', about: 'Pipelines, CI and scripts that run without anyone watching' },
  { slug: 'data-privacy', name: 'Data and privacy', about: 'Storing, moving and scoring data without losing or leaking it' },
]
export const TOPIC_SLUGS = TOPICS.map(t => t.slug)

/** Topics of a lesson; lessons older than topics are looked up in the seed file. */
export const topicsOf = lesson => lesson.topics ?? seed[lesson.id] ?? []

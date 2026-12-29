import Link from 'next/link'

export default function SiteNav() {
  return (
    <nav className="nav">
      <Link href="/">Journal</Link>
      <Link href="/projects">Projects</Link>
      <Link href="/lessons">Lessons</Link>
      <Link href="/archive">Archive</Link>
      <Link href="/search">Search</Link>
    </nav>
  )
}

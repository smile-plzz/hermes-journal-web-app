import { NextRequest, NextResponse } from 'next/server'
import { search } from '@/lib/search'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') ?? ''
  const results = search(q)
  return NextResponse.json({ query: q, count: results.length, results })
}

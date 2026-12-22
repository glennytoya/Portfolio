// src/app/api/projects/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Project from '@/models/Project'
import { getTokenFromRequest } from '@/lib/auth'
import { fail, handleError, readJson, refreshPublicPages } from '@/lib/api'
import { cleanProject } from '@/lib/input'
import { slugify } from '@/lib/utils'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')

    // Only a signed-in admin can see anything other than published projects
    const filter: Record<string, unknown> = { status: 'published' }
    if (getTokenFromRequest(req)) {
      if (status === 'draft' || status === 'published') filter.status = status
      else delete filter.status
    }
    if (searchParams.get('featured') === '1') filter.featured = true

    await connectDB()
    const data = await Project.find(filter).sort({ order: 1, createdAt: -1 }).lean()
    return NextResponse.json({ success: true, data })
  } catch (err) {
    return handleError('GET /api/projects', err)
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const data = cleanProject(await readJson(req))
    // Titles with no latin letters or digits would otherwise produce an empty slug
    data.slug ||= slugify(String(data.title || '')) || `project-${Date.now()}`

    await connectDB()
    const project = await Project.create(data)
    refreshPublicPages()
    return NextResponse.json({ success: true, data: project }, { status: 201 })
  } catch (err) {
    return handleError('POST /api/projects', err)
  }
}

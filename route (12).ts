// src/app/api/projects/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Project from '@/models/Project'
import { getTokenFromRequest } from '@/lib/auth'
import { assertId, fail, handleError, readJson, refreshPublicPages } from '@/lib/api'
import { cleanProject } from '@/lib/input'

type Params = { params: Promise<{ id: string }> }

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    assertId(id)
    await connectDB()
    const project = await Project.findById(id).lean()
    if (!project || (project.status !== 'published' && !getTokenFromRequest(req))) return fail('Not found', 404)
    return NextResponse.json({ success: true, data: project })
  } catch (err) {
    return handleError('GET /api/projects/[id]', err)
  }
}

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const { id } = await params
    assertId(id)
    const data = cleanProject(await readJson(req))
    await connectDB()
    const project = await Project.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean()
    if (!project) return fail('Not found', 404)
    refreshPublicPages()
    return NextResponse.json({ success: true, data: project })
  } catch (err) {
    return handleError('PUT /api/projects/[id]', err)
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const { id } = await params
    assertId(id)
    await connectDB()
    if (!(await Project.findByIdAndDelete(id))) return fail('Not found', 404)
    refreshPublicPages()
    return NextResponse.json({ success: true, message: 'Deleted' })
  } catch (err) {
    return handleError('DELETE /api/projects/[id]', err)
  }
}

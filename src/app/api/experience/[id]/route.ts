// src/app/api/experience/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Experience from '@/models/Experience'
import { getTokenFromRequest } from '@/lib/auth'
import { assertId, fail, handleError, pick, readJson, refreshPublicPages } from '@/lib/api'
import { EXPERIENCE_FIELDS } from '@/lib/input'

type Params = { params: Promise<{ id: string }> }

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const { id } = await params
    assertId(id)
    const data = pick(await readJson(req), EXPERIENCE_FIELDS)
    if (data.current === true) data.endDate = null // a current role has no end date
    await connectDB()
    const exp = await Experience.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean()
    if (!exp) return fail('Not found', 404)
    refreshPublicPages()
    return NextResponse.json({ success: true, data: exp })
  } catch (err) {
    return handleError('PUT /api/experience/[id]', err)
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const { id } = await params
    assertId(id)
    await connectDB()
    if (!(await Experience.findByIdAndDelete(id))) return fail('Not found', 404)
    refreshPublicPages()
    return NextResponse.json({ success: true, message: 'Deleted' })
  } catch (err) {
    return handleError('DELETE /api/experience/[id]', err)
  }
}

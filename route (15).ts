// src/app/api/skills/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Skill from '@/models/Skill'
import { getTokenFromRequest } from '@/lib/auth'
import { assertId, fail, handleError, pick, readJson, refreshPublicPages } from '@/lib/api'
import { SKILL_FIELDS } from '@/lib/input'

type Params = { params: Promise<{ id: string }> }

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const { id } = await params
    assertId(id)
    const data = pick(await readJson(req), SKILL_FIELDS)
    await connectDB()
    const skill = await Skill.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean()
    if (!skill) return fail('Not found', 404)
    refreshPublicPages()
    return NextResponse.json({ success: true, data: skill })
  } catch (err) {
    return handleError('PUT /api/skills/[id]', err)
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const { id } = await params
    assertId(id)
    await connectDB()
    if (!(await Skill.findByIdAndDelete(id))) return fail('Not found', 404)
    refreshPublicPages()
    return NextResponse.json({ success: true, message: 'Deleted' })
  } catch (err) {
    return handleError('DELETE /api/skills/[id]', err)
  }
}

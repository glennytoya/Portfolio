// src/app/api/skills/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Skill from '@/models/Skill'
import { getTokenFromRequest } from '@/lib/auth'
import { fail, handleError, pick, readJson, refreshPublicPages } from '@/lib/api'
import { SKILL_FIELDS } from '@/lib/input'

export async function GET() {
  try {
    await connectDB()
    const data = await Skill.find().sort({ category: 1, order: 1 }).lean()
    return NextResponse.json({ success: true, data })
  } catch (err) {
    return handleError('GET /api/skills', err)
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const data = pick(await readJson(req), SKILL_FIELDS)
    await connectDB()
    const skill = await Skill.create(data)
    refreshPublicPages()
    return NextResponse.json({ success: true, data: skill }, { status: 201 })
  } catch (err) {
    return handleError('POST /api/skills', err)
  }
}

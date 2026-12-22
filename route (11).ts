// src/app/api/experience/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Experience from '@/models/Experience'
import { getTokenFromRequest } from '@/lib/auth'
import { fail, handleError, pick, readJson, refreshPublicPages } from '@/lib/api'
import { EXPERIENCE_FIELDS } from '@/lib/input'

export async function GET() {
  try {
    await connectDB()
    const data = await Experience.find().sort({ order: 1, startDate: -1 }).lean()
    return NextResponse.json({ success: true, data })
  } catch (err) {
    return handleError('GET /api/experience', err)
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const data = pick(await readJson(req), EXPERIENCE_FIELDS)
    if (data.current === true) data.endDate = null // a current role has no end date
    await connectDB()
    const exp = await Experience.create(data)
    refreshPublicPages()
    return NextResponse.json({ success: true, data: exp }, { status: 201 })
  } catch (err) {
    return handleError('POST /api/experience', err)
  }
}

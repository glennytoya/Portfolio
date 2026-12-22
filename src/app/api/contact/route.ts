// src/app/api/contact/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Message from '@/models/Message'
import { getTokenFromRequest } from '@/lib/auth'
import { fail, handleError, isRateLimited, readJson } from '@/lib/api'

const LIMITS = { name: 100, email: 254, subject: 200, message: 5000 }
const STATUSES = ['unread', 'read', 'replied', 'archived']

export async function GET(req: NextRequest) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const status = new URL(req.url).searchParams.get('status')
    const filter = status && STATUSES.includes(status) ? { status } : {}

    await connectDB()
    const data = await Message.find(filter).sort({ createdAt: -1 }).lean()
    return NextResponse.json({ success: true, data })
  } catch (err) {
    return handleError('GET /api/contact', err)
  }
}

export async function POST(req: NextRequest) {
  try {
    if (isRateLimited(req, 'contact', 5, 10 * 60 * 1000)) {
      return fail('Too many messages. Please try again in a few minutes.', 429)
    }

    const body = await readJson(req)
    const data = { name: '', email: '', subject: '', message: '' }
    for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
      const raw = body[key]
      const value = typeof raw === 'string' ? raw.trim() : ''
      if (!value) return fail('All fields are required', 400)
      if (value.length > LIMITS[key]) return fail(`The ${key} field is limited to ${LIMITS[key]} characters`, 400)
      data[key] = value
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return fail('Invalid email address', 400)

    await connectDB()
    const msg = await Message.create(data)
    return NextResponse.json({ success: true, data: { id: msg._id }, message: "Message received! I'll get back to you soon." }, { status: 201 })
  } catch (err) {
    return handleError('POST /api/contact', err)
  }
}

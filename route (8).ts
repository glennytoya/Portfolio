// src/app/api/contact/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Message from '@/models/Message'
import { getTokenFromRequest } from '@/lib/auth'
import { assertId, fail, handleError, readJson } from '@/lib/api'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const { id } = await params
    assertId(id)
    const { status } = await readJson(req)
    if (typeof status !== 'string') return fail('Status is required', 400)

    await connectDB()
    const msg = await Message.findByIdAndUpdate(id, { status }, { new: true, runValidators: true }).lean()
    if (!msg) return fail('Not found', 404)
    return NextResponse.json({ success: true, data: msg })
  } catch (err) {
    return handleError('PATCH /api/contact/[id]', err)
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    if (!getTokenFromRequest(req)) return fail('Unauthorized', 401)
    const { id } = await params
    assertId(id)
    await connectDB()
    if (!(await Message.findByIdAndDelete(id))) return fail('Not found', 404)
    return NextResponse.json({ success: true, message: 'Deleted' })
  } catch (err) {
    return handleError('DELETE /api/contact/[id]', err)
  }
}

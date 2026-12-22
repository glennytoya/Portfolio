// Shared helpers for API route handlers
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import mongoose from 'mongoose'

export function fail(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status })
}

export class BadRequest extends Error {}

export function handleError(context: string, err: unknown) {
  if (err instanceof BadRequest) return fail(err.message, 400)
  if (err instanceof mongoose.Error.ValidationError) {
    return fail(Object.values(err.errors).map(e => e.message).join(' '), 400)
  }
  if (err instanceof mongoose.Error.CastError) return fail(`Invalid value for ${err.path}`, 400)
  if ((err as { code?: number })?.code === 11000) return fail('Slug already exists', 409)
  console.error(`${context}:`, err)
  return fail('Server error', 500)
}

export async function readJson(req: NextRequest): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BadRequest('Invalid request body')
  return body as Record<string, unknown>
}

export function assertId(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new BadRequest('Invalid id')
}

/** Copy only the listed fields, so clients cannot write _id, timestamps and the like */
export function pick(body: Record<string, unknown>, fields: readonly string[]) {
  return Object.fromEntries(fields.filter(f => body[f] !== undefined).map(f => [f, body[f]]))
}

// In-memory, so each serverless instance counts separately: it slows abuse but is not a hard limit
const hits = new Map<string, { count: number; resetAt: number }>()

export function isRateLimited(req: NextRequest, bucket: string, limit: number, windowMs: number) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  const key = `${bucket}:${ip}`
  const now = Date.now()
  if (hits.size > 1000) hits.forEach((v, k) => { if (v.resetAt < now) hits.delete(k) })
  const entry = hits.get(key)
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs })
    return false
  }
  return ++entry.count > limit
}

/** Show admin changes on the public site straight away instead of waiting for the cache to expire */
export function refreshPublicPages() {
  revalidatePath('/portfolio', 'layout')
}

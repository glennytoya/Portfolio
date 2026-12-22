// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { connectDB } from '@/lib/mongodb'
import Admin from '@/models/Admin'
import { signToken, setAuthCookie } from '@/lib/auth'
import { fail, handleError, isRateLimited, readJson } from '@/lib/api'

export async function POST(req: NextRequest) {
  try {
    if (isRateLimited(req, 'login', 10, 15 * 60 * 1000)) {
      return fail('Too many login attempts. Try again in 15 minutes.', 429)
    }

    const { email, password } = await readJson(req)
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return fail('Email and password required', 400)
    }

    await connectDB()
    // The schema hides the password by default, so it has to be requested explicitly
    const admin = await Admin.findOne({ email: email.trim().toLowerCase() }).select('+password')

    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return fail('Invalid credentials', 401)
    }

    const token = signToken({ adminId: admin._id.toString(), email: admin.email, name: admin.name })
    const cookie = setAuthCookie(token)

    const response = NextResponse.json({
      success: true,
      data: { name: admin.name, email: admin.email },
      message: 'Logged in successfully',
    })
    response.cookies.set(cookie)
    return response
  } catch (err) {
    return handleError('Login error', err)
  }
}

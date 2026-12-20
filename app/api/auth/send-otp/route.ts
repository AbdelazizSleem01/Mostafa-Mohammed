import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import Admin from '@/models/Admin'
import { sendLoginOtpEmail } from '@/lib/email'

const OTP_TTL_MS = 10 * 60 * 1000
const OTP_COOLDOWN_MS = 60 * 1000

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const email = typeof body?.email === 'string' ? body.email.trim() : ''

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    await dbConnect()

    const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const admin = await Admin.findOne({ email: { $regex: `^${escaped}$`, $options: 'i' } })

    // Always return success to avoid leaking whether an email is an admin account
    if (!admin) {
      return NextResponse.json({ ok: true })
    }

    const now = Date.now()
    if (admin.otpExpiresAt && admin.otpExpiresAt.getTime() - now > OTP_TTL_MS - OTP_COOLDOWN_MS) {
      return NextResponse.json(
        { error: 'Please wait a minute before requesting a new code.' },
        { status: 429 }
      )
    }

    const code = crypto.randomInt(100000, 1000000).toString()
    admin.otpHash = await bcrypt.hash(code, 10)
    admin.otpExpiresAt = new Date(now + OTP_TTL_MS)
    admin.otpAttempts = 0
    await admin.save()

    await sendLoginOtpEmail(admin.email, code)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error sending OTP:', error)
    return NextResponse.json({ error: 'Failed to send login code' }, { status: 500 })
  }
}
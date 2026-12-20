import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import Message from '@/models/Message'
import { authOptions } from '../auth/[...nextauth]/route'
import { escapeRegex, PRIVATE_NO_STORE_HEADERS } from '@/lib/security'

const VALID_STATUSES = new Set(['new', 'read', 'replied'])

// shortcut: in-memory rate limit resets on cold starts; upgrade to Upstash Redis if spam becomes an issue in production
const contactHits = new Map<string, number[]>()
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX_REQUESTS = 5

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (contactHits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS)
  if (recent.length >= RATE_MAX_REQUESTS) {
    contactHits.set(ip, recent)
    return true
  }
  recent.push(now)
  contactHits.set(ip, recent)
  return false
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const rawSearch = searchParams.get('search')?.trim().slice(0, 100) || ''
    const rawLimit = Number(searchParams.get('limit') || 50)
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 100) : 50

    const query: Record<string, unknown> = {}
    if (status && status !== 'all' && VALID_STATUSES.has(status)) {
      query.status = status
    }
    if (rawSearch) {
      const safe = escapeRegex(rawSearch)
      query.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
        { message: { $regex: safe, $options: 'i' } }
      ]
    }

    const messages = await Message.find(query).sort({ createdAt: -1, _id: -1 }).limit(limit)

    return NextResponse.json(messages, { headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Too many messages sent. Please try again later.' },
        { status: 429 }
      )
    }

    await dbConnect()
    const body = await request.json()
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const messageText = typeof body?.message === 'string' ? body.message.trim() : ''

    if (!name || !email || !messageText) {
      return NextResponse.json({ error: 'Name, email, and message are required' }, { status: 400 })
    }

    if (name.length > 100 || email.length > 254 || messageText.length > 3000) {
      return NextResponse.json({ error: 'Input exceeds maximum allowed length' }, { status: 400 })
    }

    const emailRegex = /^\S+@\S+\.\S+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Please provide a valid email address' }, { status: 400 })
    }

    const message = await Message.create({
      name,
      email,
      message: messageText,
      status: 'new'
    })

    return NextResponse.json(
      { success: true, message: 'Message sent successfully!', data: message },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating message:', error)
    return NextResponse.json({ error: 'Failed to send message. Please try again.' }, { status: 500 })
  }
}
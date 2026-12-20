import { PUBLIC_CACHE_HEADERS } from '@/lib/security'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import Video from '@/models/Video'
import { authOptions } from '../auth/[...nextauth]/route'

export async function GET() {
  try {
    await dbConnect()
    const videos = await Video.find().sort({ createdAt: -1 }).limit(100)
    return NextResponse.json(videos, { headers: PUBLIC_CACHE_HEADERS })
  } catch (error) {
    console.error('Error fetching videos:', error)
    return NextResponse.json(
      { error: 'Failed to fetch videos' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()
    const body = await request.json()

    if (!body.title || !body.description || !body.url) {
      return NextResponse.json(
        { error: 'Title, description, and URL are required' },
        { status: 400 }
      )
    }

    const video = await Video.create({
      title: String(body.title).trim(),
      description: String(body.description).trim(),
      url: String(body.url).trim(),
      embedType: body.embedType === 'link' ? 'link' : 'embed',
      cloudinaryId: typeof body.cloudinaryId === 'string' ? body.cloudinaryId : null
    })

    return NextResponse.json(video, { status: 201 })
  } catch (error) {
    console.error('Error creating video:', error)
    return NextResponse.json(
      { error: 'Failed to create video' },
      { status: 500 }
    )
  }
}
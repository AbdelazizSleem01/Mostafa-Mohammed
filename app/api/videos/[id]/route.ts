import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import mongoose from 'mongoose'
import { v2 as cloudinary } from 'cloudinary'
import dbConnect from '@/lib/dbConnect'
import Video from '@/models/Video'
import { authOptions } from '../../auth/[...nextauth]/route'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: 'Invalid video ID' }, { status: 400 })
    }

    await dbConnect()
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (typeof body.title === 'string') updateData.title = body.title.trim()
    if (typeof body.description === 'string') updateData.description = body.description.trim()
    if (typeof body.url === 'string') updateData.url = body.url.trim()
    if (body.embedType === 'embed' || body.embedType === 'link') updateData.embedType = body.embedType
    if (typeof body.cloudinaryId === 'string' || body.cloudinaryId === null) {
      updateData.cloudinaryId = body.cloudinaryId
    }

    const video = await Video.findByIdAndUpdate(id, updateData, { new: true })

    if (!video) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 })
    }

    return NextResponse.json(video)
  } catch (error) {
    console.error('Error updating video:', error)
    return NextResponse.json(
      { error: 'Failed to update video' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: 'Invalid video ID' }, { status: 400 })
    }

    await dbConnect()
    const video = await Video.findByIdAndDelete(id)

    if (!video) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 })
    }

    if (video.cloudinaryId) {
      try {
        await cloudinary.uploader.destroy(video.cloudinaryId, { resource_type: 'video' })
      } catch (err) {
        console.error('Failed to remove video from Cloudinary:', err)
      }
    }

    return NextResponse.json({ message: 'Video deleted successfully' })
  } catch (error) {
    console.error('Error deleting video:', error)
    return NextResponse.json(
      { error: 'Failed to delete video' },
      { status: 500 }
    )
  }
}
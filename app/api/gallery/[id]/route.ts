import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import mongoose from 'mongoose'
import dbConnect from '@/lib/dbConnect'
import Gallery from '@/models/Gallery'
import { v2 as cloudinary } from 'cloudinary'
import { authOptions } from '../../auth/[...nextauth]/route'
import { validateImageFile, CLOUDINARY_IMAGE_TRANSFORMATION } from '@/lib/security'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: 'Invalid gallery ID' }, { status: 400 })
    }

    await dbConnect()
    const galleryItem = await Gallery.findById(id)
    if (!galleryItem) {
      return NextResponse.json({ error: 'Gallery item not found' }, { status: 404 })
    }

    const formData = await request.formData()
    const title = typeof formData.get('title') === 'string' ? (formData.get('title') as string).trim() : ''
    const image = formData.get('image') as File | null

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    }
    galleryItem.title = title

    if (image && image.size > 0) {
      const fileError = validateImageFile(image)
      if (fileError) {
        return NextResponse.json({ error: fileError }, { status: 400 })
      }

      const buffer = Buffer.from(await image.arrayBuffer())
      const uploadResult = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: 'image',
            folder: 'barista-portfolio/gallery',
            transformation: CLOUDINARY_IMAGE_TRANSFORMATION
          },
          (error, result) => {
            if (error || !result) reject(error || new Error('Upload failed'))
            else resolve(result)
          }
        ).end(buffer)
      })

      if (galleryItem.cloudinaryId) {
        await cloudinary.uploader.destroy(galleryItem.cloudinaryId).catch(() => {})
      }

      galleryItem.imageUrl = uploadResult.secure_url
      galleryItem.cloudinaryId = uploadResult.public_id
    }

    await galleryItem.save()
    return NextResponse.json(galleryItem)
  } catch (error) {
    console.error('Error updating gallery item:', error)
    return NextResponse.json({ error: 'Failed to update gallery item' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: 'Invalid gallery ID' }, { status: 400 })
    }

    await dbConnect()
    const galleryItem = await Gallery.findById(id)
    if (!galleryItem) {
      return NextResponse.json({ error: 'Gallery item not found' }, { status: 404 })
    }

    if (galleryItem.cloudinaryId) {
      await cloudinary.uploader.destroy(galleryItem.cloudinaryId).catch(() => {})
    }

    await Gallery.findByIdAndDelete(id)
    return NextResponse.json({ message: 'Gallery item deleted successfully' })
  } catch (error) {
    console.error('Error deleting gallery item:', error)
    return NextResponse.json({ error: 'Failed to delete gallery item' }, { status: 500 })
  }
}
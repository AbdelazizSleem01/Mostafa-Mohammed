import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import mongoose from 'mongoose'
import dbConnect from '@/lib/dbConnect'
import Certificate from '@/models/Certificate'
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
      return NextResponse.json({ error: 'Invalid certificate ID' }, { status: 400 })
    }

    await dbConnect()
    const certificate = await Certificate.findById(id)
    if (!certificate) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 })
    }

    const formData = await request.formData()
    const title = typeof formData.get('title') === 'string' ? (formData.get('title') as string).trim() : ''
    const date = typeof formData.get('date') === 'string' ? (formData.get('date') as string).trim() : ''
    const image = formData.get('image') as File | null

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    }

    certificate.title = title
    certificate.date = date || undefined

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
            folder: 'barista-portfolio/certificates',
            transformation: CLOUDINARY_IMAGE_TRANSFORMATION
          },
          (error, result) => {
            if (error || !result) reject(error || new Error('Upload failed'))
            else resolve(result)
          }
        ).end(buffer)
      })

      if (certificate.cloudinaryId) {
        await cloudinary.uploader.destroy(certificate.cloudinaryId).catch(() => {})
      }

      certificate.imageUrl = uploadResult.secure_url
      certificate.cloudinaryId = uploadResult.public_id
    }

    await certificate.save()
    return NextResponse.json(certificate)
  } catch (error) {
    console.error('Error updating certificate:', error)
    return NextResponse.json({ error: 'Failed to update certificate' }, { status: 500 })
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
      return NextResponse.json({ error: 'Invalid certificate ID' }, { status: 400 })
    }

    await dbConnect()
    const certificate = await Certificate.findById(id)
    if (!certificate) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 })
    }

    if (certificate.cloudinaryId) {
      await cloudinary.uploader.destroy(certificate.cloudinaryId).catch(() => {})
    }

    await Certificate.findByIdAndDelete(id)
    return NextResponse.json({ message: 'Certificate deleted successfully' })
  } catch (error) {
    console.error('Error deleting certificate:', error)
    return NextResponse.json({ error: 'Failed to delete certificate' }, { status: 500 })
  }
}
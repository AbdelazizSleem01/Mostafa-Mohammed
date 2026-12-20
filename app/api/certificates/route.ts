import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import Certificate from '@/models/Certificate'
import { v2 as cloudinary } from 'cloudinary'
import { authOptions } from '../auth/[...nextauth]/route'
import {
  validateImageFile,
  CLOUDINARY_IMAGE_TRANSFORMATION,
  PUBLIC_CACHE_HEADERS
} from '@/lib/security'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export async function GET() {
  try {
    await dbConnect()
    const certificates = await Certificate.find().sort({ date: -1, createdAt: -1 }).limit(100)
    return NextResponse.json(certificates, { headers: PUBLIC_CACHE_HEADERS })
  } catch (error) {
    console.error('Error fetching certificates:', error)
    return NextResponse.json({ error: 'Failed to fetch certificates' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()
    const formData = await request.formData()
    const title = typeof formData.get('title') === 'string' ? (formData.get('title') as string).trim() : ''
    const date = typeof formData.get('date') === 'string' ? (formData.get('date') as string).trim() : ''
    const image = formData.get('image') as File | null

    if (!title || !image) {
      return NextResponse.json({ error: 'Title and image are required' }, { status: 400 })
    }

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

    const certificate = await Certificate.create({
      title,
      date: date || undefined,
      imageUrl: uploadResult.secure_url,
      cloudinaryId: uploadResult.public_id
    })

    return NextResponse.json(certificate, { status: 201 })
  } catch (error) {
    console.error('Error creating certificate:', error)
    return NextResponse.json({ error: 'Failed to create certificate' }, { status: 500 })
  }
}
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { v2 as cloudinary } from 'cloudinary'
import { authOptions } from '../../auth/[...nextauth]/route'

export async function POST() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME
    const apiKey = process.env.CLOUDINARY_API_KEY
    const apiSecret = process.env.CLOUDINARY_API_SECRET

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: 'Cloudinary is not configured on the server' },
        { status: 500 }
      )
    }

    const timestamp = Math.round(Date.now() / 1000)
    const folder = 'barista-portfolio/videos'
    const signature = cloudinary.utils.api_sign_request({ timestamp, folder }, apiSecret)

    return NextResponse.json({
      signature,
      timestamp,
      cloudName,
      apiKey,
      folder
    })
  } catch (error) {
    console.error('Error generating video upload signature:', error)
    return NextResponse.json(
      { error: 'Failed to prepare upload' },
      { status: 500 }
    )
  }
}
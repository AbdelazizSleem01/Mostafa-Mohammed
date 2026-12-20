import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import Analytics from '@/models/Analytics'
import Video from '@/models/Video'
import Gallery from '@/models/Gallery'
import Certificate from '@/models/Certificate'
import Message from '@/models/Message'
import { authOptions } from '../auth/[...nextauth]/route'
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/security'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const [analyticsDoc, videosCount, galleryCount, certificatesCount, messagesCount, unreadMessagesCount] =
      await Promise.all([
        Analytics.findOne().lean<{ visits?: number; lastVisit?: Date } | null>(),
        Video.countDocuments(),
        Gallery.countDocuments(),
        Certificate.countDocuments(),
        Message.countDocuments(),
        Message.countDocuments({ status: 'new' })
      ])

    return NextResponse.json(
      {
        visits: analyticsDoc?.visits ?? 0,
        videos: videosCount,
        images: galleryCount,
        certificates: certificatesCount,
        messages: messagesCount,
        unreadMessages: unreadMessagesCount,
        lastVisit: analyticsDoc?.lastVisit ?? null
      },
      { headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error fetching analytics:', error)
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 })
  }
}
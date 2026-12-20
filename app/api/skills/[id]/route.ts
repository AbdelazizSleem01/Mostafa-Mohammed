import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import mongoose from 'mongoose'
import { authOptions } from '../../auth/[...nextauth]/route'
import dbConnect from '@/lib/dbConnect'
import Skill from '@/models/Skill'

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
      return NextResponse.json({ error: 'Invalid skill ID' }, { status: 400 })
    }

    await dbConnect()
    const body = await request.json()
    const updateData: Record<string, unknown> = {}
    if (typeof body.name === 'string') updateData.name = body.name.trim()
    if (typeof body.icon === 'string') updateData.icon = body.icon.trim()
    if (typeof body.order === 'number' && Number.isFinite(body.order) && body.order >= 0) {
      updateData.order = body.order
    }

    const skill = await Skill.findByIdAndUpdate(id, updateData, { new: true })
    if (!skill) {
      return NextResponse.json({ error: 'Skill not found' }, { status: 404 })
    }

    return NextResponse.json(skill)
  } catch (error) {
    console.error('Error updating skill:', error)
    return NextResponse.json({ error: 'Failed to update skill' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: 'Invalid skill ID' }, { status: 400 })
    }

    await dbConnect()
    const skill = await Skill.findByIdAndDelete(id)
    if (!skill) {
      return NextResponse.json({ error: 'Skill not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'Skill deleted successfully' })
  } catch (error) {
    console.error('Error deleting skill:', error)
    return NextResponse.json({ error: 'Failed to delete skill' }, { status: 500 })
  }
}
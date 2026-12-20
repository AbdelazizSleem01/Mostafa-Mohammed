import mongoose from 'mongoose'

const VideoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  url: {
    type: String,
    required: true
  },
  embedType: {
    type: String,
    enum: ['embed', 'link'],
    default: 'embed'
  },
  cloudinaryId: {
    type: String,
    default: null
  }
}, {
  timestamps: true
})

VideoSchema.index({ createdAt: -1 })

export default mongoose.models.Video || mongoose.model('Video', VideoSchema)
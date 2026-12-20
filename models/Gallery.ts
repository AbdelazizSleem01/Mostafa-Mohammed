import mongoose from 'mongoose'

const GallerySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  imageUrl: {
    type: String,
    required: true
  },
  cloudinaryId: {
    type: String,
    required: true
  }
}, {
  timestamps: true
})

GallerySchema.index({ createdAt: -1 })

export default mongoose.models.Gallery || mongoose.model('Gallery', GallerySchema)
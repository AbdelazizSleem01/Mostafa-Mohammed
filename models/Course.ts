import mongoose from 'mongoose'

const CourseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  }
}, {
  timestamps: true
})

CourseSchema.index({ createdAt: -1 })

export default mongoose.models.Course || mongoose.model('Course', CourseSchema)
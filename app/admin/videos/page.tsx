'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Swal from 'sweetalert2'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import * as FaIcons from 'react-icons/fa'
import AdminModal from '@/components/admin/AdminModal'
import VideoFileUploader from '@/components/admin/VideoFileUploader'
import { parseVideoUrl } from '@/lib/videoUrl'

const videoSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  url: z
    .string()
    .trim()
    .url('Please upload a video or enter a valid URL (https://...)'),
  embedType: z.enum(['embed', 'link'])
})

type Video = z.infer<typeof videoSchema> & { _id?: string; cloudinaryId?: string | null }

export default function VideosManager() {
  const { status } = useSession()
  const router = useRouter()
  const [videos, setVideos] = useState<Video[]>([])
  const [editingVideo, setEditingVideo] = useState<Video | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [sourceMode, setSourceMode] = useState<'link' | 'upload'>('link')
  const [uploadedCloudinaryId, setUploadedCloudinaryId] = useState<string | null>(null)
  const [isUploadingFile, setIsUploadingFile] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors }
  } = useForm<Video>({
    resolver: zodResolver(videoSchema),
    defaultValues: {
      title: '',
      description: '',
      url: '',
      embedType: 'embed'
    }
  })

  const watchUrl = watch('url')
  const watchEmbedType = watch('embedType')
  const parsedPreview = parseVideoUrl(watchUrl || '', watchEmbedType)

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
    else if (status === 'authenticated') fetchVideos()
  }, [status, router])

  const fetchVideos = async () => {
    try {
      const response = await fetch('/api/videos')
      if (!response.ok) throw new Error('Failed to fetch videos')
      setVideos(await response.json())
    } catch (error) {
      console.error('Error fetching videos:', error)
      Swal.fire({ title: 'Error!', text: 'Failed to fetch videos', icon: 'error', confirmButtonColor: '#d33' })
    }
  }

  const openAddModal = (initialSource: 'link' | 'upload' = 'link') => {
    setEditingVideo(null)
    setSourceMode(initialSource)
    setUploadedCloudinaryId(null)
    setIsUploadingFile(false)
    reset({ title: '', description: '', url: '', embedType: 'embed' })
    setIsModalOpen(true)
  }

  const openEditModal = (video: Video) => {
    setEditingVideo(video)
    setSourceMode(video.cloudinaryId ? 'upload' : 'link')
    setUploadedCloudinaryId(video.cloudinaryId ?? null)
    setIsUploadingFile(false)
    reset({
      title: video.title,
      description: video.description,
      url: video.url,
      embedType: video.embedType || 'embed'
    })
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingVideo(null)
    setUploadedCloudinaryId(null)
    setIsUploadingFile(false)
    reset({ title: '', description: '', url: '', embedType: 'embed' })
  }

  const onSubmit = async (data: Video) => {
    try {
      setIsSubmitting(true)
      const payload = {
        ...data,
        cloudinaryId: sourceMode === 'upload' ? uploadedCloudinaryId : null
      }

      if (editingVideo?._id) {
        const res = await fetch(`/api/videos/${editingVideo._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
        if (!res.ok) throw new Error('Failed to update video')
        Swal.fire({ title: 'Updated!', text: 'Video updated successfully', icon: 'success', confirmButtonColor: '#6F4E37' })
      } else {
        const res = await fetch('/api/videos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
        if (!res.ok) throw new Error('Failed to create video')
        Swal.fire({ title: 'Created!', text: 'Video created successfully', icon: 'success', confirmButtonColor: '#6F4E37' })
      }
      closeModal()
      fetchVideos()
    } catch (error) {
      console.error('Error saving video:', error)
      Swal.fire({ title: 'Error!', text: 'Failed to save video', icon: 'error', confirmButtonColor: '#d33' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteVideo = async (id: string) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#6F4E37',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!'
    })

    if (result.isConfirmed) {
      try {
        const res = await fetch(`/api/videos/${id}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete video')
        Swal.fire({ title: 'Deleted!', text: 'Video has been deleted.', icon: 'success', confirmButtonColor: '#6F4E37' })
        fetchVideos()
      } catch (error) {
        console.error('Error deleting video:', error)
        Swal.fire({ title: 'Error!', text: 'Failed to delete video', icon: 'error', confirmButtonColor: '#d33' })
      }
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4"></div>
          <p className="text-coffee-dark text-lg">Loading Videos Manager...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-4 lg:p-6 xl:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <AdminPageHeader
          title="Videos Manager"
          subtitle="Upload videos or paste any video link"
          extraActions={[
            {
              label: 'Upload Video',
              icon: <FaIcons.FaCloudUploadAlt className="shrink-0" />,
              onClick: () => openAddModal('upload'),
              className: 'btn btn-sm sm:btn-md btn-square sm:w-auto sm:px-4 bg-coffee-brown hover:bg-coffee-dark text-white border-none'
            },
            {
              label: 'Add Link',
              icon: <FaIcons.FaLink className="shrink-0" />,
              onClick: () => openAddModal('link'),
              className: 'btn btn-sm sm:btn-md btn-square sm:w-auto sm:px-4 bg-amber-700 hover:bg-amber-800 text-white border-none'
            }
          ]}
        />

        {/* Videos List */}
        <div className="card bg-white/90 backdrop-blur-sm border-2 border-coffee-light shadow-coffee rounded-xl lg:rounded-2xl">
          <div className="card-body p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-2xl font-bold text-coffee-dark flex items-center gap-2">
                <FaIcons.FaList className="text-coffee-brown text-base sm:text-xl" />
                Videos Library
              </h2>
              <span className="badge bg-coffee-brown text-white px-3 py-2 text-xs sm:text-sm">
                {videos.length} {videos.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="space-y-3 sm:space-y-4">
              <AnimatePresence>
                {videos.map((video, index) => {
                  const info = parseVideoUrl(video.url, video.embedType)

                  return (
                    <motion.div
                      key={video._id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-white rounded-xl border border-coffee-light hover:shadow-coffee transition-all"
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="relative w-20 h-14 sm:w-24 sm:h-16 rounded-lg overflow-hidden bg-coffee-dark shrink-0 flex items-center justify-center">
                          {info.thumbnailUrl ? (
                            <Image src={info.thumbnailUrl} alt={video.title} fill className="object-cover" sizes="96px" />
                          ) : (
                            <div className="w-full h-full bg-linear-to-br from-coffee-brown to-amber-800 flex items-center justify-center">
                              <FaIcons.FaPlay className="text-white text-sm" />
                            </div>
                          )}
                          <span className="absolute bottom-1 right-1 badge badge-xs bg-black/75 text-white border-none text-[10px]">
                            {video.cloudinaryId ? 'Uploaded' : info.platform}
                          </span>
                        </div>

                        <div className="grow min-w-0 space-y-1">
                          <h3 className="font-bold text-coffee-dark text-sm sm:text-base line-clamp-1">
                            {video.title}
                          </h3>
                          <p className="text-coffee-medium text-xs sm:text-sm line-clamp-2">
                            {video.description}
                          </p>
                          <a
                            href={video.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-xs text-coffee-brown hover:underline max-w-full"
                          >
                            <FaIcons.FaLink className="shrink-0" />
                            <span className="truncate">{video.url}</span>
                          </a>
                        </div>
                      </div>

                      <div className="flex gap-2 w-full sm:w-auto sm:justify-end shrink-0 border-t sm:border-t-0 border-coffee-light/60 pt-2.5 sm:pt-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(video)}
                          className="btn btn-sm flex-1 sm:flex-none bg-coffee-light border-coffee-light text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                        >
                          <FaIcons.FaEdit className="text-xs sm:text-sm" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => video._id && deleteVideo(video._id)}
                          className="btn btn-sm btn-error text-white border-none gap-1.5"
                        >
                          <FaIcons.FaTrash className="text-xs sm:text-sm" />
                          <span className="sm:hidden">Delete</span>
                        </button>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>

              {videos.length === 0 && (
                <div className="text-center py-10">
                  <FaIcons.FaVideo className="text-coffee-medium text-5xl mx-auto mb-3" />
                  <p className="text-coffee-dark font-semibold text-base sm:text-lg">No videos added yet</p>
                  <div className="flex flex-wrap justify-center gap-2 mt-4">
                    <button type="button" onClick={() => openAddModal('upload')} className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none btn-sm">
                      <FaIcons.FaCloudUploadAlt className="mr-1" /> Upload Video
                    </button>
                    <button type="button" onClick={() => openAddModal('link')} className="btn btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white btn-sm">
                      <FaIcons.FaLink className="mr-1" /> Add Video Link
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Video Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingVideo ? 'Edit Video' : 'Add New Video'}
        icon={<FaIcons.FaVideo />}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Source Mode Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-coffee-light">
            <button
              type="button"
              onClick={() => setSourceMode('upload')}
              className={`btn btn-sm border-0 gap-1.5 ${
                sourceMode === 'upload'
                  ? 'bg-coffee-brown text-white hover:bg-coffee-dark'
                  : 'bg-transparent text-coffee-dark hover:bg-white/70'
              }`}
            >
              <FaIcons.FaCloudUploadAlt />
              Upload Video
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('link')}
              className={`btn btn-sm border-0 gap-1.5 ${
                sourceMode === 'link'
                  ? 'bg-coffee-brown text-white hover:bg-coffee-dark'
                  : 'bg-transparent text-coffee-dark hover:bg-white/70'
              }`}
            >
              <FaIcons.FaLink />
              Video Link
            </button>
          </div>

          {/* Title */}
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">
              Video Title *
            </label>
            <input
              type="text"
              {...register('title')}
              className={`input input-bordered w-full bg-white text-coffee-dark text-sm sm:text-base rounded-xl ${
                errors.title ? 'input-error border-2' : 'border-coffee-medium/40'
              }`}
              placeholder="e.g., Advanced Latte Art Techniques"
            />
            {errors.title && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaIcons.FaExclamationTriangle className="shrink-0" />
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">
              Description *
            </label>
            <textarea
              {...register('description')}
              className={`textarea textarea-bordered w-full bg-white text-coffee-dark text-sm sm:text-base rounded-xl resize-none ${
                errors.description ? 'textarea-error border-2' : 'border-coffee-medium/40'
              }`}
              placeholder="Describe the video content..."
              rows={3}
            />
            {errors.description && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaIcons.FaExclamationTriangle className="shrink-0" />
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Upload or Link */}
          {sourceMode === 'upload' ? (
            <div className="space-y-2">
              <label className="block text-coffee-dark font-semibold text-sm sm:text-base">
                Video File *
              </label>
              <VideoFileUploader
                onUploadingChange={setIsUploadingFile}
                onUploaded={({ url, cloudinaryId }) => {
                  setValue('url', url, { shouldValidate: true })
                  setValue('embedType', 'embed')
                  setUploadedCloudinaryId(cloudinaryId)
                }}
              />
              <input type="hidden" {...register('url')} />
              {errors.url && (
                <p className="text-red-500 text-xs flex items-center gap-1">
                  <FaIcons.FaExclamationTriangle className="shrink-0" />
                  {errors.url.message}
                </p>
              )}
            </div>
          ) : (
            <>
              <div>
                <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">
                  Video URL (Any Link) *
                </label>
                <div className="relative">
                  <FaIcons.FaLink className="absolute left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium z-10 text-sm" />
                  <input
                    type="url"
                    {...register('url')}
                    className={`input input-bordered w-full pl-10 bg-white text-coffee-dark text-sm sm:text-base rounded-xl ${
                      errors.url ? 'input-error border-2' : 'border-coffee-medium/40'
                    }`}
                    placeholder="https://youtube.com/..., instagram.com/reel/..., tiktok.com/..., .mp4..."
                  />
                </div>
                {errors.url && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <FaIcons.FaExclamationTriangle className="shrink-0" />
                    {errors.url.message}
                  </p>
                )}
                {parsedPreview.valid && (
                  <p className="text-xs text-green-700 mt-1.5 flex items-center gap-1.5">
                    <FaIcons.FaCheckCircle className="shrink-0" />
                    Detected: <strong>{parsedPreview.platform}</strong>
                    {parsedPreview.kind === 'link' ? ' (opens as external link)' : ' (embedded player)'}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">
                  Display Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'embed' as const, label: 'Embed Video', icon: FaIcons.FaPlay },
                    { value: 'link' as const, label: 'External Link', icon: FaIcons.FaExternalLinkAlt }
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setValue('embedType', option.value)}
                      className={`p-3 rounded-xl border-2 transition-all text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 ${
                        watchEmbedType === option.value
                          ? 'bg-coffee-brown border-coffee-brown text-white'
                          : 'bg-white border-coffee-light text-coffee-dark hover:border-coffee-medium'
                      }`}
                    >
                      <option.icon className="shrink-0" />
                      <span className="truncate">{option.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Live Preview */}
          {parsedPreview.valid && parsedPreview.kind !== 'link' && parsedPreview.embedUrl && (
            <div className="space-y-1.5">
              <label className="block text-coffee-dark font-semibold text-sm">
                Preview ({uploadedCloudinaryId ? 'Uploaded Video' : parsedPreview.platform})
              </label>
              <div className="relative aspect-video rounded-xl overflow-hidden border border-coffee-light bg-black">
                {parsedPreview.kind === 'iframe' ? (
                  <iframe
                    src={parsedPreview.embedUrl}
                    title="Video preview"
                    className="w-full h-full"
                    allowFullScreen
                    style={{ border: 'none' }}
                  />
                ) : (
                  <video
                    src={parsedPreview.embedUrl}
                    controls
                    playsInline
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="btn btn-ghost text-coffee-dark border border-coffee-light hover:bg-coffee-light w-full sm:w-auto"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingFile}
              className="btn w-full sm:flex-1 bg-coffee-brown hover:bg-coffee-dark border-none text-white disabled:opacity-60"
            >
              {isUploadingFile ? (
                <>
                  <span className="loading loading-spinner loading-xs"></span>
                  Waiting for upload...
                </>
              ) : isSubmitting ? (
                <>
                  <span className="loading loading-spinner loading-xs"></span>
                  {editingVideo ? 'Updating...' : 'Saving...'}
                </>
              ) : (
                <>
                  <FaIcons.FaCheck className="shrink-0" />
                  {editingVideo ? 'Update Video' : 'Save Video'}
                </>
              )}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
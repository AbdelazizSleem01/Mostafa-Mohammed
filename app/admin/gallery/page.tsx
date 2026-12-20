'use client'

import { useState, useEffect, useRef } from 'react'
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

const addGallerySchema = z.object({
  title: z.string().min(1, 'Title is required'),
  image: z.any().refine((files) => files?.length > 0, 'Image is required')
})

const editGallerySchema = z.object({
  title: z.string().min(1, 'Title is required'),
  image: z.any().optional()
})

type GalleryItem = {
  _id?: string
  title: string
  imageUrl: string
  cloudinaryId: string
}

type GalleryFormData = {
  title: string
  image?: FileList
}

export default function GalleryManager() {
  const { status } = useSession()
  const router = useRouter()
  const [gallery, setGallery] = useState<GalleryItem[]>([])
  const [uploading, setUploading] = useState(false)
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm<GalleryFormData>({
    resolver: zodResolver(editingItem ? editGallerySchema : addGallerySchema),
    defaultValues: { title: '' }
  })

  const watchImage = watch('image')

  useEffect(() => {
    if (watchImage && watchImage.length > 0) {
      const imageUrl = URL.createObjectURL(watchImage[0])
      setPreviewImage(imageUrl)
      return () => URL.revokeObjectURL(imageUrl)
    } else if (editingItem) {
      setPreviewImage(editingItem.imageUrl)
    } else {
      setPreviewImage(null)
    }
  }, [watchImage, editingItem])

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
    else if (status === 'authenticated') fetchGallery()
  }, [status, router])

  const fetchGallery = async () => {
    try {
      const response = await fetch('/api/gallery')
      if (!response.ok) throw new Error('Failed to fetch gallery')
      setGallery(await response.json())
    } catch (error) {
      console.error('Error fetching gallery:', error)
      Swal.fire('Error!', 'Failed to fetch gallery items', 'error')
    }
  }

  const openAddModal = () => {
    setEditingItem(null)
    reset({ title: '', image: undefined })
    setPreviewImage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setIsModalOpen(true)
  }

  const openEditModal = (item: GalleryItem) => {
    setEditingItem(item)
    reset({ title: item.title, image: undefined })
    setPreviewImage(item.imageUrl)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingItem(null)
    reset({ title: '', image: undefined })
    setPreviewImage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const onSubmit = async (data: GalleryFormData) => {
    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('title', data.title)
      if (data.image && data.image[0]) formData.append('image', data.image[0])

      const url = editingItem?._id ? `/api/gallery/${editingItem._id}` : '/api/gallery'
      const method = editingItem ? 'PUT' : 'POST'

      const response = await fetch(url, { method, body: formData })
      if (!response.ok) throw new Error(`Failed to ${editingItem ? 'update' : 'upload'} image`)

      Swal.fire({
        title: 'Success!',
        text: `Image ${editingItem ? 'updated' : 'uploaded'} successfully`,
        icon: 'success',
        confirmButtonColor: '#6F4E37'
      })
      closeModal()
      fetchGallery()
    } catch (error) {
      console.error('Error saving image:', error)
      Swal.fire({
        title: 'Error!',
        text: `Failed to ${editingItem ? 'update' : 'upload'} image`,
        icon: 'error',
        confirmButtonColor: '#d33'
      })
    } finally {
      setUploading(false)
    }
  }

  const deleteImage = async (id: string) => {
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
        const res = await fetch(`/api/gallery/${id}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete image')
        Swal.fire({ title: 'Deleted!', text: 'Image has been deleted.', icon: 'success', confirmButtonColor: '#6F4E37' })
        fetchGallery()
      } catch (error) {
        console.error('Error deleting image:', error)
        Swal.fire({ title: 'Error!', text: 'Failed to delete image', icon: 'error', confirmButtonColor: '#d33' })
      }
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4"></div>
          <p className="text-coffee-dark text-lg">Loading Gallery Manager...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-4 lg:p-6 xl:p-8">
      <div className="max-w-6xl mx-auto">
        <AdminPageHeader
          title="Gallery Manager"
          subtitle="Upload and manage your gallery images"
          addLabel="Add Image"
          onAdd={openAddModal}
        />

        <div className="card bg-white/90 backdrop-blur-sm shadow-coffee border-2 border-coffee-light rounded-xl lg:rounded-2xl">
          <div className="card-body p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-2xl font-bold text-coffee-dark flex items-center gap-2">
                <FaIcons.FaImages className="text-coffee-brown text-base sm:text-xl" />
                Gallery Images
              </h2>
              <span className="badge bg-coffee-brown text-white px-3 py-2 text-xs sm:text-sm">
                {gallery.length} {gallery.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {gallery.length === 0 ? (
              <div className="text-center py-10">
                <FaIcons.FaImages className="text-coffee-medium text-5xl mx-auto mb-3" />
                <p className="text-coffee-dark font-semibold text-base sm:text-lg">No images uploaded yet</p>
                <button type="button" onClick={openAddModal} className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none btn-sm mt-4">
                  <FaIcons.FaPlus className="mr-1" /> Upload First Image
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence>
                  {gallery.map((item, index) => (
                    <motion.div
                      key={item._id || `gallery-${index}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="card bg-white border border-coffee-light rounded-xl overflow-hidden shadow-sm hover:shadow-coffee transition-all"
                    >
                      <figure className="relative h-44 bg-coffee-light/30">
                        <Image
                          src={item.imageUrl}
                          alt={item.title}
                          fill
                          className="object-cover"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        />
                      </figure>
                      <div className="p-3 sm:p-4 flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-coffee-dark text-sm sm:text-base truncate flex-1">
                          {item.title}
                        </h3>
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="btn btn-sm bg-coffee-light border-coffee-light text-coffee-dark hover:bg-coffee-brown hover:text-white"
                            title="Edit image"
                          >
                            <FaIcons.FaEdit className="text-xs sm:text-sm" />
                          </button>
                          <button
                            type="button"
                            onClick={() => item._id && deleteImage(item._id)}
                            className="btn btn-error btn-sm text-white border-none"
                            title="Delete image"
                          >
                            <FaIcons.FaTrash className="text-xs sm:text-sm" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>

      <AdminModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingItem ? 'Edit Image' : 'Add New Image'}
        icon={<FaIcons.FaUpload />}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">
              Image Title *
            </label>
            <input
              type="text"
              {...register('title')}
              className={`input input-bordered w-full bg-white text-coffee-dark text-sm sm:text-base rounded-xl ${errors.title ? 'input-error border-2' : 'border-coffee-medium/40'}`}
              placeholder="e.g., Beautiful Latte Art"
            />
            {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
          </div>

          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">
              Select Image {editingItem ? '(Optional - keep current)' : '*'}
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                errors.image ? 'border-red-300 bg-red-50' : 'border-coffee-light bg-coffee-light/20 hover:border-coffee-brown'
              }`}
            >
              <input
                type="file"
                accept="image/*"
                {...register('image')}
                ref={(e) => {
                  register('image').ref(e)
                  if (e) fileInputRef.current = e
                }}
                className="hidden"
              />
              <FaIcons.FaCloudUploadAlt className="text-coffee-brown text-3xl mx-auto mb-2" />
              <p className="text-coffee-dark font-semibold text-sm">Click to choose image</p>
              <p className="text-coffee-medium text-xs mt-0.5">PNG, JPG, WEBP up to 10MB</p>
            </div>
            {errors.image && <p className="text-red-500 text-xs mt-1">{errors.image.message as string}</p>}
          </div>

          {previewImage && (
            <div className="relative rounded-xl overflow-hidden border border-coffee-light bg-white">
              <Image src={previewImage} alt="Preview" width={400} height={260} className="w-full h-44 object-cover" />
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn btn-ghost text-coffee-dark border border-coffee-light hover:bg-coffee-light w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" disabled={uploading} className="btn w-full sm:flex-1 bg-coffee-brown hover:bg-coffee-dark border-none text-white">
              {uploading ? 'Uploading...' : editingItem ? 'Update Image' : 'Upload Image'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
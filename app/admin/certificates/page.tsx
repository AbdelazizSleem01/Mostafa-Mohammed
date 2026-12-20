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

const addCertSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  date: z.string().optional(),
  image: z.any().refine((files) => files?.length > 0, 'Certificate image is required')
})

const editCertSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  date: z.string().optional(),
  image: z.any().optional()
})

type CertificateFormData = {
  title: string
  date?: string
  image?: FileList
}

interface Certificate {
  _id?: string
  title: string
  imageUrl: string
  cloudinaryId: string
  date?: string
}

const toInputDate = (value?: string) => (value ? value.slice(0, 10) : '')

export default function CertificatesManager() {
  const { status } = useSession()
  const router = useRouter()
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [uploading, setUploading] = useState(false)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [editingCertificate, setEditingCertificate] = useState<Certificate | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm<CertificateFormData>({
    resolver: zodResolver(editingCertificate ? editCertSchema : addCertSchema),
    defaultValues: { title: '', date: '' }
  })

  const watchImage = watch('image')

  useEffect(() => {
    if (watchImage && watchImage.length > 0) {
      const imageUrl = URL.createObjectURL(watchImage[0])
      setPreviewImage(imageUrl)
      return () => URL.revokeObjectURL(imageUrl)
    } else if (editingCertificate) {
      setPreviewImage(editingCertificate.imageUrl)
    } else {
      setPreviewImage(null)
    }
  }, [watchImage, editingCertificate])

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
    else if (status === 'authenticated') fetchCertificates()
  }, [status, router])

  const fetchCertificates = async () => {
    try {
      const response = await fetch('/api/certificates')
      if (!response.ok) throw new Error('Failed to fetch certificates')
      setCertificates(await response.json())
    } catch (error) {
      console.error('Error fetching certificates:', error)
      Swal.fire({ title: 'Error!', text: 'Failed to fetch certificates', icon: 'error', confirmButtonColor: '#d33' })
    }
  }

  const openAddModal = () => {
    setEditingCertificate(null)
    reset({ title: '', date: '', image: undefined })
    setPreviewImage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setIsModalOpen(true)
  }

  const openEditModal = (cert: Certificate) => {
    setEditingCertificate(cert)
    reset({ title: cert.title, date: toInputDate(cert.date), image: undefined })
    setPreviewImage(cert.imageUrl)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingCertificate(null)
    reset({ title: '', date: '', image: undefined })
    setPreviewImage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const onSubmit = async (data: CertificateFormData) => {
    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('title', data.title)
      if (data.date) formData.append('date', data.date)
      if (data.image && data.image.length > 0) formData.append('image', data.image[0])

      const url = editingCertificate?._id ? `/api/certificates/${editingCertificate._id}` : '/api/certificates'
      const method = editingCertificate ? 'PUT' : 'POST'

      const response = await fetch(url, { method, body: formData })
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `Failed to ${editingCertificate ? 'update' : 'upload'} certificate`)
      }

      Swal.fire({
        title: 'Success!',
        text: `Certificate ${editingCertificate ? 'updated' : 'uploaded'} successfully`,
        icon: 'success',
        confirmButtonColor: '#6F4E37'
      })
      closeModal()
      fetchCertificates()
    } catch (error) {
      console.error('Error saving certificate:', error)
      Swal.fire({
        title: 'Error!',
        text: `Failed to ${editingCertificate ? 'update' : 'upload'} certificate`,
        icon: 'error',
        confirmButtonColor: '#d33'
      })
    } finally {
      setUploading(false)
    }
  }

  const deleteCertificate = async (id: string) => {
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
        const res = await fetch(`/api/certificates/${id}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete certificate')
        Swal.fire({ title: 'Deleted!', text: 'Certificate has been deleted.', icon: 'success', confirmButtonColor: '#6F4E37' })
        fetchCertificates()
      } catch (error) {
        console.error('Error deleting certificate:', error)
        Swal.fire({ title: 'Error!', text: 'Failed to delete certificate', icon: 'error', confirmButtonColor: '#d33' })
      }
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4"></div>
          <p className="text-coffee-dark text-lg">Loading Certificates Manager...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-4 lg:p-6 xl:p-8">
      <div className="max-w-6xl mx-auto">
        <AdminPageHeader
          title="Certificates Manager"
          subtitle="Manage your certificates & achievements"
          addLabel="Add Certificate"
          onAdd={openAddModal}
        />

        <div className="card bg-white/90 backdrop-blur-sm shadow-coffee border-2 border-coffee-light rounded-xl lg:rounded-2xl">
          <div className="card-body p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-2xl font-bold text-coffee-dark flex items-center gap-2">
                <FaIcons.FaCertificate className="text-coffee-brown text-base sm:text-xl" />
                My Certificates
              </h2>
              <span className="badge bg-coffee-brown text-white px-3 py-2 text-xs sm:text-sm">
                {certificates.length} {certificates.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {certificates.length === 0 ? (
              <div className="text-center py-10">
                <FaIcons.FaCertificate className="text-coffee-medium text-5xl mx-auto mb-3" />
                <p className="text-coffee-dark font-semibold text-base sm:text-lg">No certificates uploaded yet</p>
                <button type="button" onClick={openAddModal} className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none btn-sm mt-4">
                  <FaIcons.FaPlus className="mr-1" /> Upload First Certificate
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                <AnimatePresence>
                  {certificates.map((cert) => (
                    <motion.div
                      key={cert._id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="card bg-white border border-coffee-light rounded-xl overflow-hidden shadow-sm hover:shadow-coffee transition-all"
                    >
                      <figure className="relative h-44 bg-white border-b border-coffee-light/60">
                        <Image
                          src={cert.imageUrl}
                          alt={cert.title}
                          fill
                          className="object-contain p-3"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        />
                      </figure>
                      <div className="p-3 sm:p-4 space-y-2">
                        <h3 className="font-bold text-coffee-dark text-sm sm:text-base line-clamp-2 min-h-[2.5rem]">
                          {cert.title}
                        </h3>
                        {cert.date && (
                          <p className="text-coffee-medium text-xs sm:text-sm flex items-center gap-1.5">
                            <FaIcons.FaCalendarAlt className="text-coffee-brown shrink-0" />
                            {new Date(cert.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                          </p>
                        )}
                        <div className="flex gap-2 pt-2 border-t border-coffee-light/60">
                          <button
                            type="button"
                            onClick={() => openEditModal(cert)}
                            className="btn btn-sm flex-1 bg-coffee-light border-coffee-light text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                          >
                            <FaIcons.FaEdit className="text-xs" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => cert._id && deleteCertificate(cert._id)}
                            className="btn btn-error btn-sm text-white border-none gap-1.5"
                          >
                            <FaIcons.FaTrash className="text-xs" />
                            Delete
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
        title={editingCertificate ? 'Edit Certificate' : 'Add New Certificate'}
        icon={<FaIcons.FaAward />}
      >
        <form onSubmit={handleSubmit((data) => onSubmit(data as CertificateFormData))} className="space-y-4">
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">
              Certificate Title *
            </label>
            <input
              type="text"
              {...register('title')}
              className={`input input-bordered w-full bg-white text-coffee-dark text-sm sm:text-base rounded-xl ${errors.title ? 'input-error border-2' : 'border-coffee-medium/40'}`}
              placeholder="e.g., Professional Barista Certification"
            />
            {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
          </div>

          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">
              Issue Date
            </label>
            <input
              type="date"
              {...register('date')}
              className="input input-bordered w-full bg-white text-coffee-dark border-coffee-medium/40 text-sm sm:text-base rounded-xl"
            />
          </div>

          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">
              Certificate Image {editingCertificate ? '(Optional - keep current)' : '*'}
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
              <FaIcons.FaCertificate className="text-coffee-brown text-3xl mx-auto mb-2" />
              <p className="text-coffee-dark font-semibold text-sm">Click to upload certificate</p>
              <p className="text-coffee-medium text-xs mt-0.5">PNG, JPG, WEBP up to 10MB</p>
            </div>
            {errors.image && <p className="text-red-500 text-xs mt-1">{errors.image.message as string}</p>}
          </div>

          {previewImage && (
            <div className="relative rounded-xl overflow-hidden border border-coffee-light bg-white">
              <Image src={previewImage} alt="Certificate Preview" width={400} height={260} className="w-full h-44 object-contain bg-white" />
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn btn-ghost text-coffee-dark border border-coffee-light hover:bg-coffee-light w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" disabled={uploading} className="btn w-full sm:flex-1 bg-coffee-brown hover:bg-coffee-dark border-none text-white">
              {uploading ? 'Saving...' : editingCertificate ? 'Update Certificate' : 'Upload Certificate'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
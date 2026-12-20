'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Swal from 'sweetalert2'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import { motion, AnimatePresence } from 'framer-motion'
import * as FaIcons from 'react-icons/fa'
import AdminModal from '@/components/admin/AdminModal'

const careerSchema = z.object({
  workplace: z.string().min(1, 'Workplace is required'),
  position: z.string().min(1, 'Position is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional(),
  isCurrent: z.boolean()
})

type CareerFormData = z.infer<typeof careerSchema>
type CareerItem = CareerFormData & { _id?: string }

const toInputDate = (value?: string) => (value ? value.slice(0, 10) : '')

export default function CareerManager() {
  const { status } = useSession()
  const router = useRouter()
  const [career, setCareer] = useState<CareerItem[]>([])
  const [editingItem, setEditingItem] = useState<CareerItem | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors }
  } = useForm<CareerFormData>({
    resolver: zodResolver(careerSchema),
    defaultValues: { workplace: '', position: '', startDate: '', endDate: '', isCurrent: false }
  })

  const isCurrent = watch('isCurrent')

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
    else if (status === 'authenticated') fetchCareer()
  }, [status, router])

  useEffect(() => {
    if (isCurrent) setValue('endDate', '')
  }, [isCurrent, setValue])

  const fetchCareer = async () => {
    try {
      const response = await fetch('/api/career')
      if (!response.ok) throw new Error('Failed to fetch career')
      const data = await response.json()
      setCareer(
        data.sort(
          (a: CareerItem, b: CareerItem) =>
            new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
        )
      )
    } catch (error) {
      console.error('Error fetching career:', error)
      Swal.fire({ title: 'Error!', text: 'Failed to fetch career items', icon: 'error', confirmButtonColor: '#d33' })
    }
  }

  const openAddModal = () => {
    setEditingItem(null)
    reset({ workplace: '', position: '', startDate: '', endDate: '', isCurrent: false })
    setIsModalOpen(true)
  }

  const openEditModal = (item: CareerItem) => {
    setEditingItem(item)
    reset({
      workplace: item.workplace,
      position: item.position,
      startDate: toInputDate(item.startDate),
      endDate: item.isCurrent ? '' : toInputDate(item.endDate),
      isCurrent: Boolean(item.isCurrent)
    })
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingItem(null)
    reset({ workplace: '', position: '', startDate: '', endDate: '', isCurrent: false })
  }

  const onSubmit = async (data: CareerFormData) => {
    try {
      setIsSubmitting(true)
      const submitData = { ...data, endDate: data.isCurrent ? undefined : data.endDate }

      if (editingItem?._id) {
        const res = await fetch(`/api/career/${editingItem._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(submitData)
        })
        if (!res.ok) throw new Error('Failed to update career item')
        Swal.fire({ title: 'Updated!', text: 'Career item updated successfully', icon: 'success', confirmButtonColor: '#6F4E37' })
      } else {
        const res = await fetch('/api/career', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(submitData)
        })
        if (!res.ok) throw new Error('Failed to create career item')
        Swal.fire({ title: 'Created!', text: 'Career item created successfully', icon: 'success', confirmButtonColor: '#6F4E37' })
      }
      closeModal()
      fetchCareer()
    } catch (error) {
      console.error('Error saving career item:', error)
      Swal.fire({ title: 'Error!', text: 'Failed to save career item', icon: 'error', confirmButtonColor: '#d33' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteCareerItem = async (id: string) => {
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
        const res = await fetch(`/api/career/${id}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete career item')
        Swal.fire({ title: 'Deleted!', text: 'Career item has been deleted.', icon: 'success', confirmButtonColor: '#6F4E37' })
        fetchCareer()
      } catch (error) {
        console.error('Error deleting career item:', error)
        Swal.fire({ title: 'Error!', text: 'Failed to delete career item', icon: 'error', confirmButtonColor: '#d33' })
      }
    }
  }

  const formatDate = (dateString: string) =>
    dateString ? new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short' }) : ''

  const calculateDuration = (startDate: string, endDate?: string, isCurrentJob?: boolean) => {
    const start = new Date(startDate)
    const end = isCurrentJob ? new Date() : new Date(endDate || '')
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return ''
    const totalMonths = Math.max(0, (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()))
    const yrs = Math.floor(totalMonths / 12)
    const mos = totalMonths % 12
    if (yrs === 0 && mos === 0) return 'Less than 1 month'
    return [yrs > 0 ? `${yrs} yr${yrs > 1 ? 's' : ''}` : '', mos > 0 ? `${mos} mo${mos > 1 ? 's' : ''}` : ''].filter(Boolean).join(' ')
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4"></div>
          <p className="text-coffee-dark text-lg">Loading Career Manager...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-4 lg:p-6 xl:p-8">
      <div className="max-w-5xl mx-auto">
        <AdminPageHeader
          title="Career Manager"
          subtitle="Manage your work experience & timeline"
          addLabel="Add Experience"
          onAdd={openAddModal}
        />

        <div className="card bg-white/90 backdrop-blur-sm shadow-coffee border-2 border-coffee-light rounded-xl lg:rounded-2xl">
          <div className="card-body p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-2xl font-bold text-coffee-dark flex items-center gap-2">
                <FaIcons.FaHistory className="text-coffee-brown text-base sm:text-xl" />
                Career Timeline
              </h2>
              <span className="badge bg-coffee-brown text-white px-3 py-2 text-xs sm:text-sm">
                {career.length} {career.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="space-y-3 sm:space-y-4">
              <AnimatePresence>
                {career.map((item, index) => (
                  <motion.div
                    key={item._id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4 p-3 sm:p-4 bg-white rounded-xl border border-coffee-light hover:shadow-coffee transition-all"
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="flex flex-col items-center shrink-0 mt-1.5">
                        <div className={`w-3.5 h-3.5 rounded-full ${item.isCurrent ? 'bg-green-500 ring-4 ring-green-200' : 'bg-coffee-brown'}`} />
                        {index < career.length - 1 && <div className="w-0.5 h-10 bg-coffee-light mt-1.5" />}
                      </div>
                      <div className="grow min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-coffee-dark text-base sm:text-lg">{item.position}</h3>
                          <span className={`badge badge-sm border ${item.isCurrent ? 'bg-green-100 text-green-800 border-green-200' : 'bg-coffee-light text-coffee-dark border-coffee-medium'}`}>
                            {item.isCurrent ? 'Current' : 'Completed'}
                          </span>
                        </div>
                        <p className="text-coffee-brown font-semibold text-sm sm:text-base">{item.workplace}</p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-coffee-medium">
                          <span className="flex items-center gap-1.5">
                            <FaIcons.FaCalendarAlt className="text-coffee-brown shrink-0" />
                            {formatDate(item.startDate)} - {item.isCurrent ? 'Present' : formatDate(item.endDate || '')}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <FaIcons.FaClock className="text-coffee-brown shrink-0" />
                            {calculateDuration(item.startDate, item.endDate, item.isCurrent)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 w-full sm:w-auto sm:justify-end shrink-0 border-t sm:border-t-0 border-coffee-light/60 pt-2.5 sm:pt-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="btn btn-sm flex-1 sm:flex-none bg-coffee-light border-coffee-light text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                      >
                        <FaIcons.FaEdit className="text-xs sm:text-sm" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => item._id && deleteCareerItem(item._id)}
                        className="btn btn-sm btn-error text-white border-none gap-1.5"
                      >
                        <FaIcons.FaTrash className="text-xs sm:text-sm" />
                        <span className="sm:hidden">Delete</span>
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {career.length === 0 && (
                <div className="text-center py-10">
                  <FaIcons.FaBriefcase className="text-coffee-medium text-5xl mx-auto mb-3" />
                  <p className="text-coffee-dark font-semibold text-base sm:text-lg">No career items added yet</p>
                  <button type="button" onClick={openAddModal} className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none btn-sm mt-4">
                    <FaIcons.FaPlus className="mr-1" /> Add Experience
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <AdminModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingItem ? 'Edit Career Item' : 'Add New Career Item'}
        icon={<FaIcons.FaBriefcase />}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">Workplace *</label>
            <input
              type="text"
              {...register('workplace')}
              className={`input input-bordered w-full bg-white text-coffee-dark text-sm sm:text-base rounded-xl ${errors.workplace ? 'input-error border-2' : 'border-coffee-medium/40'}`}
              placeholder="e.g., Starbucks Coffee Company"
            />
            {errors.workplace && <p className="text-red-500 text-xs mt-1">{errors.workplace.message}</p>}
          </div>

          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">Position *</label>
            <input
              type="text"
              {...register('position')}
              className={`input input-bordered w-full bg-white text-coffee-dark text-sm sm:text-base rounded-xl ${errors.position ? 'input-error border-2' : 'border-coffee-medium/40'}`}
              placeholder="e.g., Head Barista & Trainer"
            />
            {errors.position && <p className="text-red-500 text-xs mt-1">{errors.position.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">Start Date *</label>
              <input
                type="date"
                {...register('startDate')}
                className={`input input-bordered w-full bg-white text-coffee-dark text-sm sm:text-base rounded-xl ${errors.startDate ? 'input-error border-2' : 'border-coffee-medium/40'}`}
              />
              {errors.startDate && <p className="text-red-500 text-xs mt-1">{errors.startDate.message}</p>}
            </div>

            <div>
              <label className="block text-coffee-dark font-semibold mb-1.5 text-sm sm:text-base">End Date</label>
              <input
                type="date"
                {...register('endDate')}
                disabled={isCurrent}
                className="input input-bordered w-full bg-white text-coffee-dark border-coffee-medium/40 text-sm sm:text-base rounded-xl disabled:bg-gray-100 disabled:text-gray-400"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 p-3 bg-coffee-light/40 rounded-xl border border-coffee-light cursor-pointer">
            <input
              type="checkbox"
              {...register('isCurrent')}
              className="checkbox bg-white border-coffee-medium checked:bg-coffee-brown checked:border-coffee-brown mt-0.5"
            />
            <div className="min-w-0">
              <span className="block text-coffee-dark font-semibold text-sm sm:text-base">I currently work here</span>
              <span className="block text-coffee-medium text-xs mt-0.5">Leave end date empty if this is your current position</span>
            </div>
          </label>

          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn btn-ghost text-coffee-dark border border-coffee-light hover:bg-coffee-light w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn w-full sm:flex-1 bg-coffee-brown hover:bg-coffee-dark border-none text-white">
              {isSubmitting ? 'Saving...' : editingItem ? 'Update Career Item' : 'Add Career Item'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
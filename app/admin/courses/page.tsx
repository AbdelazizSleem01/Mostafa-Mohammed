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
import {
  FaArrowLeft,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSave,
  FaGraduationCap,
  FaListAlt,
  FaBook,
  FaChalkboardTeacher,
  FaCheckCircle
} from 'react-icons/fa'
import AdminModal from '@/components/admin/AdminModal'

const courseSchema = z.object({
  name: z.string().min(1, 'Course name is required'),
  description: z.string().min(1, 'Description is required')
})

type Course = z.infer<typeof courseSchema> & { _id?: string }

export default function CoursesManager() {
  const { status } = useSession()
  const router = useRouter()
  const [courses, setCourses] = useState<Course[]>([])
  const [editingCourse, setEditingCourse] = useState<Course | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<Course>({
    resolver: zodResolver(courseSchema),
    defaultValues: { name: '', description: '' }
  })

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
    else if (status === 'authenticated') fetchCourses()
  }, [status, router])

  const fetchCourses = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/courses')
      if (!response.ok) throw new Error('Failed to fetch courses')
      setCourses(await response.json())
    } catch (error) {
      console.error('Error fetching courses:', error)
      Swal.fire({ icon: 'error', title: 'Error!', text: 'Failed to fetch courses', background: '#FAF3E4', color: '#6F4E37' })
    } finally {
      setIsLoading(false)
    }
  }

  const openAddModal = () => {
    setEditingCourse(null)
    reset({ name: '', description: '' })
    setIsModalOpen(true)
  }

  const openEditModal = (course: Course) => {
    setEditingCourse(course)
    reset({ name: course.name, description: course.description })
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingCourse(null)
    reset({ name: '', description: '' })
  }

  const onSubmit = async (data: Course) => {
    try {
      if (editingCourse?._id) {
        const res = await fetch(`/api/courses/${editingCourse._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error('Failed to update course')
        Swal.fire({ icon: 'success', title: 'Updated!', text: 'Course updated successfully', background: '#FAF3E4', color: '#6F4E37', timer: 2000, showConfirmButton: false })
      } else {
        const res = await fetch('/api/courses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error('Failed to create course')
        Swal.fire({ icon: 'success', title: 'Created!', text: 'Course created successfully', background: '#FAF3E4', color: '#6F4E37', timer: 2000, showConfirmButton: false })
      }
      closeModal()
      fetchCourses()
    } catch (error) {
      console.error('Error saving course:', error)
      Swal.fire({ icon: 'error', title: 'Error!', text: 'Failed to save course', background: '#FAF3E4', color: '#6F4E37' })
    }
  }

  const deleteCourse = async (id: string) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#6F4E37',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!',
      background: '#FAF3E4',
      color: '#6F4E37'
    })
    if (result.isConfirmed) {
      try {
        const res = await fetch(`/api/courses/${id}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete course')
        Swal.fire({ icon: 'success', title: 'Deleted!', text: 'Course has been deleted.', background: '#FAF3E4', color: '#6F4E37', timer: 2000, showConfirmButton: false })
        fetchCourses()
      } catch (error) {
        console.error('Error deleting course:', error)
        Swal.fire({ icon: 'error', title: 'Error!', text: 'Failed to delete course', background: '#FAF3E4', color: '#6F4E37' })
      }
    }
  }

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4"></div>
          <p className="text-coffee-dark text-lg">Loading Courses...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light via-amber-50 to-coffee-light p-3 sm:p-4 lg:p-6 xl:p-8">
      <div className="max-w-5xl mx-auto">
        <AdminPageHeader
          title="Courses Manager"
          subtitle="Manage your coffee courses & workshops"
          addLabel="Add Course"
          onAdd={openAddModal}
        />

        <div className="card bg-white/90 shadow-coffee border-2 border-coffee-light rounded-xl sm:rounded-2xl">
          <div className="card-body p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-2xl font-bold text-coffee-dark flex items-center gap-2">
                <FaListAlt className="text-coffee-brown text-base sm:text-xl" />
                Courses List
              </h2>
              <span className="badge bg-coffee-brown border-coffee-brown text-white px-3 py-2 text-xs sm:text-sm">
                {courses.length} {courses.length === 1 ? 'Course' : 'Courses'}
              </span>
            </div>

            <AnimatePresence>
              {courses.length === 0 ? (
                <div className="text-center py-10">
                  <FaGraduationCap className="text-coffee-medium text-5xl mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-coffee-dark mb-1">No Courses Yet</h3>
                  <button type="button" onClick={openAddModal} className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none btn-sm mt-3">
                    <FaPlus className="mr-1" /> Add First Course
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {courses.map((course, index) => (
                    <motion.div
                      key={course._id || `course-${index}`}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-white rounded-xl border border-coffee-light hover:shadow-coffee transition-all"
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <FaCheckCircle className="text-green-500 mt-1 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-coffee-dark text-sm sm:text-base">{course.name}</h3>
                          <p className="text-coffee-medium text-xs sm:text-sm line-clamp-2 mt-1">{course.description}</p>
                        </div>
                      </div>

                      <div className="flex gap-2 w-full sm:w-auto sm:justify-end shrink-0 border-t sm:border-t-0 border-coffee-light/60 pt-2.5 sm:pt-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(course)}
                          className="btn btn-sm flex-1 sm:flex-none bg-coffee-light border-coffee-light text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                        >
                          <FaEdit className="text-xs sm:text-sm" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => course._id && deleteCourse(course._id)}
                          className="btn btn-sm btn-error text-white border-none gap-1.5"
                        >
                          <FaTrash className="text-xs sm:text-sm" />
                          <span className="sm:hidden">Delete</span>
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AdminModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingCourse ? 'Edit Course' : 'Add New Course'}
        icon={<FaGraduationCap />}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="form-control">
            <label className="label p-0 mb-1.5">
              <span className="label-text text-coffee-dark font-semibold text-sm sm:text-base flex items-center gap-1.5">
                <FaBook className="text-coffee-brown shrink-0" />
                Course Name *
              </span>
            </label>
            <input
              type="text"
              {...register('name')}
              className={`input input-bordered w-full bg-white text-coffee-dark text-sm sm:text-base rounded-xl ${errors.name ? 'input-error border-2' : 'border-coffee-medium/40'}`}
              placeholder="e.g., Latte Art Masterclass"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div className="form-control">
            <label className="label p-0 mb-1.5">
              <span className="label-text text-coffee-dark font-semibold text-sm sm:text-base flex items-center gap-1.5">
                <FaChalkboardTeacher className="text-coffee-brown shrink-0" />
                Course Description *
              </span>
            </label>
            <textarea
              {...register('description')}
              className={`textarea textarea-bordered w-full bg-white text-coffee-dark text-sm sm:text-base rounded-xl min-h-[110px] ${errors.description ? 'textarea-error border-2' : 'border-coffee-medium/40'}`}
              placeholder="Describe the course content..."
              rows={4}
            />
            {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn btn-ghost text-coffee-dark border border-coffee-light hover:bg-coffee-light w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn w-full sm:flex-1 bg-coffee-brown hover:bg-coffee-dark border-none text-white">
              <FaSave className="shrink-0" />
              {isSubmitting ? 'Saving...' : editingCourse ? 'Update Course' : 'Add Course'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
'use client'

import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Swal from 'sweetalert2'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FaArrowLeft, FaPlus, FaEdit, FaTrash, FaSave, FaCogs, FaListAlt,
  FaSortNumericDown, FaCheckCircle, FaCoffee, FaMugHot, FaSeedling, FaAward,
  FaFire, FaStar, FaChartLine, FaUsers, FaLightbulb, FaHeart, FaRocket,
  FaMagic, FaCrown, FaGraduationCap, FaBriefcase, FaCamera, FaVideo, FaMusic,
  FaPaintBrush, FaCode, FaMobile, FaLaptop, FaCloud, FaLeaf, FaSun, FaMoon,
  FaGlobe, FaToolbox, FaCog, FaWrench, FaBolt, FaShieldAlt, FaBook,
  FaCertificate, FaMedal, FaTrophy, FaGem, FaUserTie, FaUserGraduate, FaUserCog
} from 'react-icons/fa'
import AdminModal from '@/components/admin/AdminModal'

const skillSchema = z.object({
  name: z.string().min(1, 'Skill name is required'),
  order: z.number().min(0).optional(),
  icon: z.string().min(1, 'Icon is required')
})

type Skill = z.infer<typeof skillSchema> & { _id?: string }

const availableIcons = [
  { name: 'FaCoffee', component: FaCoffee, label: 'Coffee' },
  { name: 'FaMugHot', component: FaMugHot, label: 'Mug' },
  { name: 'FaSeedling', component: FaSeedling, label: 'Seedling' },
  { name: 'FaAward', component: FaAward, label: 'Award' },
  { name: 'FaFire', component: FaFire, label: 'Fire' },
  { name: 'FaStar', component: FaStar, label: 'Star' },
  { name: 'FaChartLine', component: FaChartLine, label: 'Chart' },
  { name: 'FaUsers', component: FaUsers, label: 'Users' },
  { name: 'FaLightbulb', component: FaLightbulb, label: 'Lightbulb' },
  { name: 'FaHeart', component: FaHeart, label: 'Heart' },
  { name: 'FaRocket', component: FaRocket, label: 'Rocket' },
  { name: 'FaMagic', component: FaMagic, label: 'Magic' },
  { name: 'FaCrown', component: FaCrown, label: 'Crown' },
  { name: 'FaGraduationCap', component: FaGraduationCap, label: 'Graduation' },
  { name: 'FaBriefcase', component: FaBriefcase, label: 'Briefcase' },
  { name: 'FaCamera', component: FaCamera, label: 'Camera' },
  { name: 'FaVideo', component: FaVideo, label: 'Video' },
  { name: 'FaMusic', component: FaMusic, label: 'Music' },
  { name: 'FaPaintBrush', component: FaPaintBrush, label: 'Paint' },
  { name: 'FaCode', component: FaCode, label: 'Code' },
  { name: 'FaMobile', component: FaMobile, label: 'Mobile' },
  { name: 'FaLaptop', component: FaLaptop, label: 'Laptop' },
  { name: 'FaCloud', component: FaCloud, label: 'Cloud' },
  { name: 'FaLeaf', component: FaLeaf, label: 'Leaf' },
  { name: 'FaSun', component: FaSun, label: 'Sun' },
  { name: 'FaMoon', component: FaMoon, label: 'Moon' },
  { name: 'FaGlobe', component: FaGlobe, label: 'Globe' },
  { name: 'FaToolbox', component: FaToolbox, label: 'Toolbox' },
  { name: 'FaCog', component: FaCog, label: 'Cog' },
  { name: 'FaWrench', component: FaWrench, label: 'Wrench' },
  { name: 'FaBolt', component: FaBolt, label: 'Bolt' },
  { name: 'FaShieldAlt', component: FaShieldAlt, label: 'Shield' },
  { name: 'FaBook', component: FaBook, label: 'Book' },
  { name: 'FaCertificate', component: FaCertificate, label: 'Certificate' },
  { name: 'FaMedal', component: FaMedal, label: 'Medal' },
  { name: 'FaTrophy', component: FaTrophy, label: 'Trophy' },
  { name: 'FaGem', component: FaGem, label: 'Gem' },
  { name: 'FaUserTie', component: FaUserTie, label: 'Business' },
  { name: 'FaUserGraduate', component: FaUserGraduate, label: 'Graduate' },
  { name: 'FaUserCog', component: FaUserCog, label: 'Settings' }
]

export default function SkillsManager() {
  const { status } = useSession()
  const router = useRouter()
  const [skills, setSkills] = useState<Skill[]>([])
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedIcon, setSelectedIcon] = useState('FaCoffee')
  const [showIconPicker, setShowIconPicker] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<Skill>({
    resolver: zodResolver(skillSchema),
    defaultValues: { name: '', order: 0, icon: 'FaCoffee' }
  })

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
    else if (status === 'authenticated') fetchSkills()
  }, [status, router])

  const fetchSkills = async () => {
    try {
      setIsLoading(true)
      const res = await fetch('/api/skills')
      if (!res.ok) throw new Error('Failed to fetch skills')
      setSkills(await res.json())
    } catch (error) {
      console.error('Error fetching skills:', error)
      Swal.fire({ icon: 'error', title: 'Error!', text: 'Failed to fetch skills', background: '#FAF3E4', color: '#6F4E37' })
    } finally {
      setIsLoading(false)
    }
  }

  const openAddModal = () => {
    setEditingSkill(null)
    setSelectedIcon('FaCoffee')
    setShowIconPicker(false)
    reset({ name: '', order: 0, icon: 'FaCoffee' })
    setIsModalOpen(true)
  }

  const openEditModal = (skill: Skill) => {
    setEditingSkill(skill)
    setSelectedIcon(skill.icon || 'FaCoffee')
    setShowIconPicker(false)
    reset({ name: skill.name, order: skill.order ?? 0, icon: skill.icon || 'FaCoffee' })
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingSkill(null)
    setSelectedIcon('FaCoffee')
    setShowIconPicker(false)
    reset({ name: '', order: 0, icon: 'FaCoffee' })
  }

  const onSubmit = async (data: Skill) => {
    try {
      if (editingSkill?._id) {
        const res = await fetch(`/api/skills/${editingSkill._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error('Failed to update skill')
        Swal.fire({ icon: 'success', title: 'Updated!', text: 'Skill updated successfully', background: '#FAF3E4', color: '#6F4E37', timer: 2000, showConfirmButton: false })
      } else {
        const res = await fetch('/api/skills', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error('Failed to create skill')
        Swal.fire({ icon: 'success', title: 'Created!', text: 'Skill created successfully', background: '#FAF3E4', color: '#6F4E37', timer: 2000, showConfirmButton: false })
      }
      closeModal()
      fetchSkills()
    } catch (error) {
      console.error('Error saving skill:', error)
      Swal.fire({ icon: 'error', title: 'Error!', text: 'Failed to save skill', background: '#FAF3E4', color: '#6F4E37' })
    }
  }

  const deleteSkill = async (id: string) => {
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
        const res = await fetch(`/api/skills/${id}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete skill')
        Swal.fire({ icon: 'success', title: 'Deleted!', text: 'Skill has been deleted.', background: '#FAF3E4', color: '#6F4E37', timer: 2000, showConfirmButton: false })
        fetchSkills()
      } catch (error) {
        console.error('Error deleting skill:', error)
        Swal.fire({ icon: 'error', title: 'Error!', text: 'Failed to delete skill', background: '#FAF3E4', color: '#6F4E37' })
      }
    }
  }

  const handleIconSelect = (iconName: string) => {
    setValue('icon', iconName)
    setSelectedIcon(iconName)
    setShowIconPicker(false)
  }

  const getIconComponent = (iconName: string) => {
    const found = availableIcons.find((i) => i.name === iconName)
    return found ? found.component : FaCoffee
  }

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4"></div>
          <p className="text-coffee-dark text-lg">Loading Skills...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light via-amber-50 to-coffee-light p-3 sm:p-4 lg:p-6 xl:p-8">
      <div className="max-w-5xl mx-auto">
        <AdminPageHeader
          title="Skills Manager"
          subtitle="Manage your professional skills and icons"
          addLabel="Add Skill"
          onAdd={openAddModal}
        />

        <div className="card bg-white/90 shadow-coffee border-2 border-coffee-light rounded-xl sm:rounded-2xl">
          <div className="card-body p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-2xl font-bold text-coffee-dark flex items-center gap-2">
                <FaListAlt className="text-coffee-brown text-base sm:text-xl" />
                Skills List
              </h2>
              <span className="badge bg-coffee-brown border-coffee-brown text-white px-3 py-2 text-xs sm:text-sm">
                {skills.length} {skills.length === 1 ? 'Skill' : 'Skills'}
              </span>
            </div>

            {skills.length === 0 ? (
              <div className="text-center py-10">
                <FaCogs className="text-coffee-medium text-5xl mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-coffee-dark mb-1">No Skills Yet</h3>
                <button type="button" onClick={openAddModal} className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none btn-sm mt-3">
                  <FaPlus className="mr-1" /> Add First Skill
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {skills.map((skill, index) => {
                    const IconComponent = getIconComponent(skill.icon)
                    return (
                      <motion.div
                        key={skill._id || `skill-${index}`}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ delay: index * 0.04 }}
                        className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 sm:p-4 bg-white rounded-xl border border-coffee-light hover:shadow-coffee transition-all"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="p-2.5 bg-coffee-light rounded-xl shrink-0">
                            <IconComponent className="text-coffee-brown text-lg sm:text-xl" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <FaCheckCircle className="text-green-500 shrink-0 text-sm" />
                              <h3 className="font-bold text-coffee-dark text-sm sm:text-base truncate">
                                {skill.name}
                              </h3>
                            </div>
                            <span className="badge badge-outline border-coffee-medium text-coffee-dark text-xs mt-1">
                              Order: {skill.order || 0}
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-2 w-full sm:w-auto sm:justify-end shrink-0 border-t sm:border-t-0 border-coffee-light/60 pt-2.5 sm:pt-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(skill)}
                            className="btn btn-sm flex-1 sm:flex-none bg-coffee-light border-coffee-light text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                          >
                            <FaEdit className="text-xs sm:text-sm" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => skill._id && deleteSkill(skill._id)}
                            className="btn btn-sm btn-error text-white border-none gap-1.5"
                          >
                            <FaTrash className="text-xs sm:text-sm" />
                            <span className="sm:hidden">Delete</span>
                          </button>
                        </div>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>

      <AdminModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingSkill ? 'Edit Skill' : 'Add New Skill'}
        icon={<FaCogs />}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="form-control">
              <label className="label p-0 mb-1.5">
                <span className="label-text text-coffee-dark font-semibold text-sm sm:text-base">Skill Name *</span>
              </label>
              <input
                type="text"
                {...register('name')}
                className={`input input-bordered w-full bg-white text-coffee-dark text-sm sm:text-base rounded-xl ${errors.name ? 'input-error border-2' : 'border-coffee-medium/40'}`}
                placeholder="e.g., Latte Art"
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>

            <div className="form-control">
              <label className="label p-0 mb-1.5">
                <span className="label-text text-coffee-dark font-semibold text-sm sm:text-base flex items-center gap-1.5">
                  <FaSortNumericDown className="text-coffee-brown shrink-0" />
                  Display Order
                </span>
              </label>
              <input
                type="number"
                {...register('order', { valueAsNumber: true })}
                className="input input-bordered w-full bg-white text-coffee-dark border-coffee-medium/40 text-sm sm:text-base rounded-xl"
                placeholder="0"
                min="0"
              />
            </div>
          </div>

          <div className="form-control">
            <label className="label p-0 mb-1.5">
              <span className="label-text text-coffee-dark font-semibold text-sm sm:text-base">Select Icon *</span>
            </label>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-coffee-light rounded-xl border border-coffee-medium shrink-0">
                {React.createElement(getIconComponent(selectedIcon), { className: 'text-xl text-coffee-brown' })}
              </div>
              <button
                type="button"
                onClick={() => setShowIconPicker(!showIconPicker)}
                className="btn btn-sm btn-outline border-coffee-medium text-coffee-dark hover:bg-coffee-light flex-1"
              >
                {showIconPicker ? 'Hide Icons' : `Change Icon (${selectedIcon})`}
              </button>
            </div>
            <input type="hidden" {...register('icon')} />

            {showIconPicker && (
              <div className="mt-2 p-3 bg-coffee-light/60 rounded-xl border border-coffee-medium/40">
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5 max-h-44 overflow-y-auto">
                  {availableIcons.map((icon) => (
                    <button
                      key={icon.name}
                      type="button"
                      onClick={() => handleIconSelect(icon.name)}
                      className={`p-2 rounded-lg transition-all ${
                        selectedIcon === icon.name
                          ? 'bg-coffee-brown text-white shadow'
                          : 'bg-white text-coffee-dark hover:bg-coffee-medium hover:text-white'
                      }`}
                      title={icon.label}
                    >
                      <icon.component className="text-base mx-auto" />
                    </button>
                  ))}
                </div>
              </div>
            )}
            {errors.icon && <p className="text-red-500 text-xs mt-1">{errors.icon.message}</p>}
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn btn-ghost text-coffee-dark border border-coffee-light hover:bg-coffee-light w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn w-full sm:flex-1 bg-coffee-brown hover:bg-coffee-dark border-none text-white">
              <FaSave className="shrink-0" />
              {isSubmitting ? 'Saving...' : editingSkill ? 'Update Skill' : 'Add Skill'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
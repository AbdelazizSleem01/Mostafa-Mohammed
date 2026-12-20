'use client'

import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FaTimes } from 'react-icons/fa'

interface AdminModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  icon?: React.ReactNode
  children: React.ReactNode
  maxWidthClass?: string
}

export default function AdminModal({
  isOpen,
  onClose,
  title,
  icon,
  children,
  maxWidthClass = 'max-w-xl'
}: AdminModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} bg-white rounded-2xl shadow-2xl border-2 border-coffee-light overflow-hidden max-h-[92vh] flex flex-col`}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 bg-linear-to-r from-coffee-brown to-amber-700 text-white shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {icon && <span className="shrink-0 text-lg sm:text-xl">{icon}</span>}
                <h2 className="text-lg sm:text-xl font-bold truncate">{title}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="btn btn-sm btn-circle bg-white/20 hover:bg-white/30 border-0 text-white shrink-0"
              >
                <FaTimes />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
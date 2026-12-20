'use client'

import { useRouter } from 'next/navigation'
import { FaArrowLeft, FaPlus } from 'react-icons/fa'

interface ExtraAction {
  label: string
  icon: React.ReactNode
  onClick: () => void
  className?: string
}

interface AdminPageHeaderProps {
  title: string
  subtitle: string
  addLabel?: string
  onAdd?: () => void
  extraActions?: ExtraAction[]
}

export default function AdminPageHeader({
  title,
  subtitle,
  addLabel,
  onAdd,
  extraActions
}: AdminPageHeaderProps) {
  const router = useRouter()

  return (
    <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
      <div className="min-w-0 flex-1">
        <h1 className="text-xl sm:text-3xl font-bold text-coffee-dark leading-tight truncate">
          {title}
        </h1>
        <p className="text-coffee-medium text-xs sm:text-base truncate mt-0.5">
          {subtitle}
        </p>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {extraActions?.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            title={action.label}
            aria-label={action.label}
            className={
              action.className ||
              'btn btn-sm sm:btn-md btn-square sm:w-auto sm:px-4 bg-amber-700 hover:bg-amber-800 text-white border-none'
            }
          >
            {action.icon}
            <span className="hidden sm:inline">{action.label}</span>
          </button>
        ))}

        {onAdd && addLabel && (
          <button
            type="button"
            onClick={onAdd}
            title={addLabel}
            aria-label={addLabel}
            className="btn btn-sm sm:btn-md btn-square sm:w-auto sm:px-4 bg-coffee-brown hover:bg-coffee-dark text-white border-none"
          >
            <FaPlus className="shrink-0" />
            <span className="hidden sm:inline">{addLabel}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => router.push('/admin/dashboard')}
          title="Back to Dashboard"
          aria-label="Back to Dashboard"
          className="btn btn-sm sm:btn-md btn-square sm:w-auto sm:px-4 btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white"
        >
          <FaArrowLeft className="shrink-0" />
          <span className="hidden sm:inline">Dashboard</span>
        </button>
      </div>
    </div>
  )
}
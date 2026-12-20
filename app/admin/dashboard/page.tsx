'use client'

import React, { useEffect, useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  FaEye,
  FaChartBar,
  FaVideo,
  FaImages,
  FaCertificate,
  FaBriefcase,
  FaGraduationCap,
  FaUserCog,
  FaChartLine,
  FaCogs,
  FaSignOutAlt,
} from 'react-icons/fa'
import { LuMessageCircle, LuSettings } from 'react-icons/lu'

interface Stats {
  visits: number
  videos: number
  images: number
  certificates: number
}

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<Stats>({
    visits: 0,
    videos: 0,
    images: 0,
    certificates: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchStats()
    }
  }, [status, router])

  const fetchStats = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/analytics')
      if (response.ok) {
        setStats(await response.json())
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/login' })
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4"></div>
          <p className="text-coffee-dark">Loading Dashboard...</p>
        </div>
      </div>
    )
  }

  const statCards = [
    { title: 'Visits', value: stats.visits, icon: FaChartLine },
    { title: 'Videos', value: stats.videos, icon: FaVideo },
    { title: 'Images', value: stats.images, icon: FaImages },
    { title: 'Certs', value: stats.certificates, icon: FaCertificate }
  ]

  const adminLinks = [
    { href: '/admin/skills', label: 'Skills', description: 'Professional skills', icon: FaUserCog, color: 'text-blue-600', bgColor: 'bg-blue-100' },
    { href: '/admin/courses', label: 'Courses', description: 'Courses & workshops', icon: FaGraduationCap, color: 'text-green-600', bgColor: 'bg-green-100' },
    { href: '/admin/videos', label: 'Videos', description: 'Video gallery', icon: FaVideo, color: 'text-purple-600', bgColor: 'bg-purple-100' },
    { href: '/admin/gallery', label: 'Gallery', description: 'Photo gallery', icon: FaImages, color: 'text-pink-600', bgColor: 'bg-pink-100' },
    { href: '/admin/certificates', label: 'Certificates', description: 'Certifications', icon: FaCertificate, color: 'text-amber-600', bgColor: 'bg-amber-100' },
    { href: '/admin/career', label: 'Career', description: 'Work timeline', icon: FaBriefcase, color: 'text-indigo-600', bgColor: 'bg-indigo-100' },
    { href: '/admin/messages', label: 'Messages', description: 'Visitor messages', icon: LuMessageCircle, color: 'text-orange-600', bgColor: 'bg-orange-100' },
    { href: '/admin/settings', label: 'Settings', description: 'Account & security', icon: LuSettings, color: 'text-amber-700', bgColor: 'bg-amber-100' }
  ]

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light via-amber-50 to-coffee-light">
      {/* Compact Admin Top Bar */}
      <nav className="navbar bg-white/90 backdrop-blur-md border-b border-coffee-light sticky top-0 z-40 px-3 sm:px-6 lg:px-10 min-h-14">
        <div className="navbar-start">
          <h1 className="text-lg sm:text-2xl font-bold text-coffee-dark flex items-center gap-2 whitespace-nowrap">
            <FaCogs className="text-coffee-brown" />
            Admin Dashboard
          </h1>
        </div>

        <div className="navbar-end gap-2">
          <button
            onClick={() => router.push('/')}
            className="btn btn-sm sm:btn-md bg-coffee-brown hover:bg-coffee-dark text-white border-none flex items-center gap-1.5"
          >
            <FaEye />
            <span className="hidden xs:inline sm:inline">View Site</span>
          </button>

          <button
            onClick={handleSignOut}
            className="btn btn-sm sm:btn-md btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white flex items-center gap-1.5"
            title="Sign Out"
          >
            <FaSignOutAlt />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {/* Compact Welcome */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h2 className="text-xl sm:text-3xl font-bold text-coffee-dark">
            Welcome back, {session?.user?.name || 'Admin'}!
          </h2>
          <p className="text-coffee-medium text-xs sm:text-base">
            Manage your portfolio content and track performance
          </p>
        </div>

        {/* All 4 Stats in ONE Single Row */}
        <div className="grid grid-cols-4 gap-2 sm:gap-4">
          {statCards.map((stat) => (
            <motion.div
              key={stat.title}
              whileHover={{ y: -2 }}
              className="bg-white/90 rounded-xl border border-coffee-light shadow-sm p-2 sm:p-4 h-full flex flex-col sm:flex-row items-center justify-center sm:justify-between text-center sm:text-left gap-1 sm:gap-3"
            >
              <div className="w-7 h-7 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-linear-to-r from-amber-700 to-amber-500 text-white flex items-center justify-center shrink-0 sm:order-2">
                <stat.icon className="text-xs sm:text-lg" />
              </div>
              <div className="min-w-0 sm:order-1">
                <p className="text-base sm:text-3xl font-bold text-coffee-dark leading-none tabular-nums">
                  {stat.value}
                </p>
                <p className="text-[11px] sm:text-sm font-medium text-coffee-medium truncate mt-0.5">
                  {stat.title}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Quick Actions — 2 columns on mobile, 3 on tablet, 4 on desktop */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {adminLinks.map((link) => (
            <Link key={link.href} href={link.href} className="block">
              <motion.div
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.98 }}
                className="bg-white rounded-xl sm:rounded-2xl shadow-sm hover:shadow-coffee border border-coffee-light p-3 sm:p-5 h-full transition-all group"
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-2.5 sm:gap-3.5">
                  <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${link.bgColor} ${link.color} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
                    <link.icon className="text-lg sm:text-xl" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-coffee-dark group-hover:text-coffee-brown text-sm sm:text-base truncate">
                      {link.label}
                    </h3>
                    <p className="text-coffee-medium text-xs line-clamp-1 mt-0.5">
                      {link.description}
                    </p>
                  </div>
                </div>
              </motion.div>
            </Link>
          ))}
        </div>

        {/* Compact Recent Activity */}
        <div className="bg-white/90 rounded-xl sm:rounded-2xl shadow-sm border border-coffee-light p-3.5 sm:p-5">
          <h3 className="font-bold text-coffee-dark text-sm sm:text-base mb-2.5 flex items-center gap-2">
            <FaChartBar className="text-coffee-brown" />
            Recent Activity
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
            <div className="flex items-center justify-between p-2.5 bg-coffee-light/60 rounded-lg">
              <span className="flex items-center gap-2 text-coffee-dark">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Dashboard accessed
              </span>
              <span className="text-coffee-medium">Just now</span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-coffee-light/60 rounded-lg">
              <span className="flex items-center gap-2 text-coffee-dark">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                Statistics synced
              </span>
              <span className="text-coffee-medium">Live</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
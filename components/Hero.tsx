'use client'

import Image from 'next/image'
import { FaInstagram, FaLinkedin, FaYoutube, FaFileDownload, FaCoffee, FaAward, FaGraduationCap } from 'react-icons/fa'

export default function Hero() {
  const handleDownloadCV = () => {
    const cvUrl = '/cv/cv.pdf'
    const link = document.createElement('a')
    link.href = cvUrl
    link.download = 'Mostafa_CoffeeMaster_CV.pdf'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const socialLinks = [
    {
      icon: FaInstagram,
      href: 'https://www.instagram.com/mostafamohmed36/',
      color: 'hover:text-pink-600',
      bgColor: 'hover:bg-pink-100',
      label: 'Instagram'
    },
    {
      icon: FaLinkedin,
      href: 'https://www.linkedin.com/in/mostafa-desha-920956392/',
      color: 'hover:text-blue-600',
      bgColor: 'hover:bg-blue-100',
      label: 'LinkedIn'
    },
    {
      icon: FaYoutube,
      href: 'https://www.youtube.com/@mostafadesha-h6n',
      color: 'hover:text-red-600',
      bgColor: 'hover:bg-red-100',
      label: 'YouTube'
    }
  ]

  const stats = [
    { icon: FaCoffee, number: '4+', label: 'Years Exp' },
    { icon: FaAward, number: '5000+', label: 'Cups Served' },
    { icon: FaGraduationCap, number: '8+', label: 'Methods' }
  ]

  return (
    <section className="relative overflow-hidden bg-linear-to-br from-coffee-light via-amber-50 to-coffee-light pt-4 pb-12 sm:py-16 lg:min-h-[calc(100vh-5rem)] lg:flex lg:items-center">
      <div className="absolute inset-0 opacity-10 pointer-events-none" aria-hidden="true">
        <div className="absolute top-10 left-4 text-5xl">☕</div>
        <div className="absolute top-16 right-16 text-3xl">🌱</div>
        <div className="absolute bottom-12 left-8 text-4xl">✨</div>
        <div className="absolute bottom-10 right-10 text-5xl">💫</div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col lg:flex-row-reverse items-center justify-between gap-6 sm:gap-10 lg:gap-14 max-w-6xl mx-auto">
          {/* 1. Portrait First on Mobile, Right Side on Desktop */}
          <div className="relative shrink-0">
            <div className="relative p-1.5 sm:p-2 rounded-full bg-linear-to-tr from-coffee-brown via-amber-500 to-coffee-brown shadow-2xl">
              <div className="w-44 h-44 sm:w-60 sm:h-60 lg:w-96 lg:h-96 relative rounded-full overflow-hidden border-4 border-white bg-coffee-light">
                <Image
                  src="/barista.webp"
                  alt="Professional Barista - Mostafa Mohammed"
                  fill
                  className="object-cover hover:scale-105 transition-transform duration-300"
                  priority
                  sizes="(max-width: 640px) 176px, (max-width: 1024px) 240px, 384px"
                />
              </div>
            </div>

            {/* Subtle floating role badge */}
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-sm border border-coffee-light shadow-lg rounded-full px-3.5 py-1 flex items-center gap-1.5 whitespace-nowrap">
              <FaCoffee className="text-coffee-brown text-xs sm:text-sm" />
              <span className="text-xs sm:text-sm font-semibold text-coffee-dark">
                Specialty Coffee Expert
              </span>
            </div>
          </div>

          {/* 2. Content Underneath on Mobile, Left Side on Desktop */}
          <div className="text-center lg:text-left max-w-xl lg:max-w-2xl space-y-4 sm:space-y-6">
            <div className="space-y-1.5 sm:space-y-2">
              <p className="text-xs sm:text-sm uppercase tracking-widest font-semibold text-amber-700">
                Professional Barista
              </p>
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-coffee-dark leading-tight">
                Mostafa <span className="text-coffee-brown">Mohammed</span>
              </h1>
            </div>

            <p className="text-sm sm:text-base lg:text-lg text-coffee-dark/80 leading-relaxed">
              Dedicated Barista with 4+ years of experience in specialty coffee,
              espresso preparation, and customer service — crafting high-quality
              beverages and memorable café experiences.
            </p>

            {/* Compact Single-Row Stats Strip */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 max-w-md mx-auto lg:mx-0">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white/80 backdrop-blur-sm border border-coffee-light rounded-xl p-2.5 sm:p-3.5 shadow-sm flex flex-col items-center lg:items-start"
                >
                  <div className="flex items-center gap-1.5 text-coffee-brown mb-0.5">
                    <stat.icon className="text-sm sm:text-base shrink-0" />
                    <span className="text-base sm:text-xl font-bold text-coffee-dark tabular-nums">
                      {stat.number}
                    </span>
                  </div>
                  <span className="text-[11px] sm:text-xs font-medium text-coffee-medium">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Action Buttons — Side-by-side even on mobile */}
            <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2.5 sm:gap-4 pt-1 justify-center lg:justify-start">
              <a
                className="btn btn-md sm:btn-lg bg-coffee-brown hover:bg-coffee-dark text-white border-none shadow-lg flex items-center justify-center gap-2 text-xs sm:text-base transition-transform hover:scale-[1.02] active:scale-95"
                href="https://www.instagram.com/mostafamohmed36/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaInstagram className="text-base shrink-0" />
                <span>View Insta</span>
              </a>

              <button
                type="button"
                className="btn btn-md sm:btn-lg btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white flex items-center justify-center gap-2 text-xs sm:text-base transition-transform hover:scale-[1.02] active:scale-95"
                onClick={handleDownloadCV}
              >
                <FaFileDownload className="text-base shrink-0" />
                <span>Download CV</span>
              </button>
            </div>

            {/* Social Links */}
            <div className="flex justify-center lg:justify-start gap-3 pt-1">
              {socialLinks.map((social) => (
                <a
                  key={social.href}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white border border-coffee-light shadow-sm flex items-center justify-center text-coffee-dark transition-all duration-200 hover:-translate-y-0.5 ${social.color} ${social.bgColor}`}
                >
                  <social.icon className="text-lg" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Scroll Hint */}
      <button
        type="button"
        aria-label="Scroll to skills"
        onClick={() => window.scrollTo({ top: window.innerHeight, behavior: 'smooth' })}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden lg:flex w-6 h-10 border-2 border-coffee-brown rounded-full justify-center cursor-pointer"
      >
        <span className="w-1 h-3 bg-coffee-brown rounded-full mt-2 animate-bounce" />
      </button>
    </section>
  )
}
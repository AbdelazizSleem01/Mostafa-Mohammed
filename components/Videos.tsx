'use client'

import { useEffect, useState } from 'react'
import { motion, easeOut } from 'framer-motion'
import { FaPlay, FaEye, FaExternalLinkAlt, FaYoutube, FaCameraRetro, FaVideo, FaHandSparkles, FaClipboard } from 'react-icons/fa'
import Image from 'next/image'
import { parseVideoUrl } from '@/lib/videoUrl'
import CoffeeVideoPlayer from '@/components/CoffeeVideoPlayer'
import CoffeeYouTubePlayer from '@/components/CoffeeYouTubePlayer'

interface Video {
  _id: string
  title: string
  description: string
  url: string
  embedType: 'embed' | 'link'
}

export default function Videos() {
  const [videos, setVideos] = useState<Video[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchVideos()
  }, [])

  const fetchVideos = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/videos')
      if (response.ok) {
        const data = await response.json()
        setVideos(data)
      }
    } catch (error) {
      console.error('Error fetching videos:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <section id="videos" className="py-20 bg-linear-to-br from-white to-amber-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 space-y-4">
            <div className="skeleton w-20 h-20 rounded-full mx-auto"></div>
            <div className="skeleton h-10 w-64 mx-auto"></div>
            <div className="skeleton h-5 w-96 max-w-full mx-auto"></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {[0, 1].map((i) => (
              <div key={i} className="card bg-white border-2 border-coffee-light/50 rounded-2xl overflow-hidden shadow">
                <div className="skeleton aspect-video w-full rounded-none"></div>
                <div className="p-6 space-y-3">
                  <div className="skeleton h-7 w-3/4"></div>
                  <div className="skeleton h-4 w-full"></div>
                  <div className="skeleton h-4 w-2/3"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section id="videos" className="py-20 bg-linear-to-br from-white to-amber-50 relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute inset-0 opacity-5 pointer-events-none">
        <div className="absolute top-10 left-10 text-6xl"><FaCameraRetro /></div>
        <div className="absolute top-1/4 right-20 text-4xl"><FaVideo /></div>
        <div className="absolute bottom-20 left-20 text-5xl"><FaHandSparkles /> </div>
        <div className="absolute bottom-10 right-10 text-6xl"><FaClipboard /></div>
      </div>

      <div className="container mx-auto px-4 relative z-10">
        {/* Hero Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <motion.div
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="inline-flex items-center justify-center w-20 h-20 bg-coffee-brown rounded-full mb-6 shadow-xl"
          >
            <FaPlay className="text-white text-3xl ml-1" />
          </motion.div>

          <h2 className="text-5xl lg:text-6xl font-bold text-coffee-dark mb-6">
            Video <span className="text-coffee-brown">Gallery</span>
          </h2>

          <p className="text-xl text-coffee-medium max-w-2xl mx-auto leading-relaxed">
            Explore our premium collection of coffee brewing tutorials, latte art masterpieces,
            and exclusive behind-the-scenes moments from the world of specialty coffee.
          </p>
        </motion.div>

        {/* Videos Grid */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={{
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { staggerChildren: 0.15 } }
          }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16"
        >
          {videos.length > 0 ? (
            videos.map((video) => {
              const parsed = parseVideoUrl(video.url, video.embedType === 'link' ? 'link' : 'embed')

              return (
                <motion.div
                  key={video._id}
                  variants={{
                    hidden: { y: 50, opacity: 0 },
                    visible: { y: 0, opacity: 1, transition: { duration: 0.7, ease: easeOut } }
                  }}
                  whileHover={{ y: -10, scale: 1.02 }}
                  className="group"
                >
                  <div className="card bg-white/90 backdrop-blur-sm border-2 border-coffee-light/50 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden h-full">
                    <div className="relative">
                      <div className="relative aspect-video bg-black rounded-t-2xl overflow-hidden">
                        <div className="absolute top-3 left-3 z-30 pointer-events-none">
                          <div className="bg-coffee-brown backdrop-blur-lg rounded-xl p-1 flex items-center gap-3 shadow-2xl border border-white/50">
                            <Image
                              src="/logo.png"
                              alt="logo"
                              width={45}
                              height={45}
                              className="rounded-md"
                            />
                          </div>
                        </div>

                        {parsed.kind === 'iframe' && parsed.youtubeId ? (
                          <div className="absolute inset-0 w-full h-full">
                            <CoffeeYouTubePlayer
                              videoId={parsed.youtubeId}
                              poster={parsed.thumbnailUrl}
                              title={video.title}
                            />
                          </div>
                        ) : parsed.kind === 'iframe' && parsed.embedUrl ? (
                          <iframe
                            src={parsed.embedUrl}
                            loading="lazy"
                            title={video.title}
                            className="absolute inset-0 w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            style={{ border: 'none' }}
                          />
                        ) : parsed.kind === 'video' && parsed.embedUrl ? (
                          <div className="absolute inset-0 w-full h-full">
                            <CoffeeVideoPlayer
                              src={parsed.embedUrl}
                              poster={parsed.thumbnailUrl}
                              title={video.title}
                            />
                          </div>
                        ) : (
                          <a
                            href={video.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-linear-to-br from-coffee-dark via-coffee-brown to-amber-900 text-white p-6 text-center"
                          >
                            {parsed.thumbnailUrl && (
                              <Image
                                src={parsed.thumbnailUrl}
                                alt={video.title}
                                fill
                                sizes="(max-width: 1024px) 100vw, 50vw"
                                className="object-cover opacity-40"
                              />
                            )}
                            <div className="relative z-10 flex flex-col items-center gap-3">
                              <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm border border-white/40 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <FaPlay className="text-white text-2xl ml-1" />
                              </div>
                              <span className="badge bg-black/50 text-white border-white/30 px-3 py-2">
                                Watch on {parsed.platform}
                              </span>
                            </div>
                          </a>
                        )}

                        {/* Animated Bottom Bar */}
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-linear-to-r from-coffee-brown via-amber-600 to-coffee-brown transform scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left" />
                      </div>

                      {/* Video Info */}
                      <div className="p-6 space-y-4">
                        <h3 className="text-2xl font-bold text-coffee-dark group-hover:text-coffee-brown transition-colors duration-300 line-clamp-2">
                          {video.title}
                        </h3>

                        <p className="text-coffee-medium leading-relaxed line-clamp-3">
                          {video.description}
                        </p>

                        <div className="flex items-center justify-between pt-4 border-t border-coffee-light/50">
                          <div className="flex items-center text-coffee-medium">
                            <div className="flex items-center gap-2">
                              <FaEye className="text-coffee-brown" />
                              <span className="text-sm font-medium whitespace-nowrap">{parsed.platform}</span>
                            </div>
                          </div>

                          <motion.button
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => window.open(video.url, '_blank', 'noopener,noreferrer')}
                            className="btn btn-sm bg-coffee-brown hover:bg-coffee-dark text-white border-none shadow-lg"
                          >
                            <FaExternalLinkAlt className="text-xs" />
                            <span className="ml-2">Watch Full</span>
                          </motion.button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })
          ) : (
            <div className="col-span-2 text-center py-20">
              <div className="text-8xl mb-6">Video Camera</div>
              <h3 className="text-3xl font-bold text-coffee-dark mb-4">Videos Coming Soon</h3>
              <p className="text-coffee-medium text-lg max-w-md mx-auto">
                Exciting coffee content is on the way: brewing guides, latte art tutorials,
                and behind-the-scenes from the specialty coffee world!
              </p>
            </div>
          )}
        </motion.div>

        {/* Call to Action */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-center"
        >
          <div className="bg-coffee-light/80 backdrop-blur-sm rounded-3xl p-10 max-w-3xl mx-auto border-2 border-coffee-brown/20 shadow-2xl">
            <h3 className="text-3xl font-bold text-coffee-dark mb-4">
              Want More Coffee Content?
            </h3>
            <p className="text-coffee-medium text-lg mb-8">
              Subscribe to our channel for exclusive tutorials, pro tips, and behind-the-scenes content.
            </p>
            <motion.a
              href="https://www.youtube.com/@mostafadesha-h6n"
              target="_blank"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="btn btn-lg bg-coffee-brown hover:bg-coffee-dark text-white border-none shadow-xl text-xl px-3 whitespace-nowrap"
            >
              <FaYoutube className="text-2xl mr-2" />
              Subscribe on YouTube
            </motion.a>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
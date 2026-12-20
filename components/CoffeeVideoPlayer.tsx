'use client'

import { useRef, useState, useEffect } from 'react'
import { FaPlay, FaPause, FaVolumeUp, FaVolumeMute, FaExpand, FaCompress } from 'react-icons/fa'

interface CoffeeVideoPlayerProps {
  src: string
  poster?: string | null
  title: string
}

const formatTime = (sec: number) => {
  if (!isFinite(sec) || sec < 0) return '0:00'
  const mins = Math.floor(sec / 60)
  const secs = Math.floor(sec % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export default function CoffeeVideoPlayer({ src, poster, title }: CoffeeVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [isPlaying, setIsPlaying] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [showControls, setShowControls] = useState(true)

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange)
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    }
  }, [])

  const scheduleHide = () => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    setShowControls(true)
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setShowControls(false)
      }
    }, 2500)
  }

  const togglePlay = async () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      try {
        await v.play()
        setHasStarted(true)
        setIsPlaying(true)
        scheduleHide()
      } catch {
        // Ignore autoplay rejection
      }
    } else {
      v.pause()
      setIsPlaying(false)
      setShowControls(true)
    }
  }

  const toggleMute = () => {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    setIsMuted(v.muted)
  }

  const toggleFullscreen = async () => {
    const el = containerRef.current
    if (!el) return
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // Fallback for iOS Safari
      const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
      v?.webkitEnterFullscreen?.()
    }
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = videoRef.current
    if (!v) return
    const next = Number(e.target.value)
    v.currentTime = next
    setCurrentTime(next)
  }

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHide}
      onTouchStart={scheduleHide}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className="relative w-full h-full bg-coffee-dark select-none group/player"
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster || undefined}
        preload="metadata"
        playsInline
        aria-label={title}
        onClick={togglePlay}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => {
          setIsPlaying(true)
          setHasStarted(true)
        }}
        onPause={() => {
          setIsPlaying(false)
          setShowControls(true)
        }}
        onEnded={() => {
          setIsPlaying(false)
          setShowControls(true)
        }}
        className="w-full h-full object-contain bg-black cursor-pointer"
      />

      {/* Big Centered Coffee Play Button Overlay (before start or when paused) */}
      {!isPlaying && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={`Play ${title}`}
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 hover:bg-black/35 transition-colors cursor-pointer"
        >
          <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-coffee-brown/95 hover:bg-amber-700 text-white border-4 border-amber-200/80 shadow-2xl flex items-center justify-center transition-transform duration-200 hover:scale-110 active:scale-95">
            <FaPlay className="text-xl sm:text-2xl ml-1" />
          </span>
        </button>
      )}

      {/* Coffee-Styled Bottom Controls Bar */}
      <div
        className={`absolute inset-x-0 bottom-0 z-30 bg-linear-to-t from-coffee-dark/95 via-coffee-dark/75 to-transparent px-3 sm:px-4 pt-6 pb-2.5 sm:pb-3 transition-opacity duration-200 ${
          showControls || !hasStarted ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Custom Progress Scrubber */}
        <div className="relative flex items-center mb-2">
          <div className="w-full h-1.5 bg-coffee-light/30 rounded-full overflow-hidden pointer-events-none">
            <div
              className="h-full bg-linear-to-r from-amber-500 to-amber-300 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="Seek video"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>

        {/* Control Buttons Row */}
        <div className="flex items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-8 h-8 rounded-full bg-coffee-brown hover:bg-amber-600 text-white flex items-center justify-center transition-colors shadow"
            >
              {isPlaying ? <FaPause className="text-xs" /> : <FaPlay className="text-xs ml-0.5" />}
            </button>

            <span className="text-xs sm:text-sm font-medium text-amber-100 tabular-nums">
              {formatTime(currentTime)} <span className="text-amber-300/70">/</span> {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-coffee-brown text-amber-100 hover:text-white flex items-center justify-center transition-colors"
            >
              {isMuted ? <FaVolumeMute className="text-sm" /> : <FaVolumeUp className="text-sm" />}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-coffee-brown text-amber-100 hover:text-white flex items-center justify-center transition-colors"
            >
              {isFullscreen ? <FaCompress className="text-sm" /> : <FaExpand className="text-sm" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
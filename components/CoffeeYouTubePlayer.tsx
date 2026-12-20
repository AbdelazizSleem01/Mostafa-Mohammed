'use client'

import { useRef, useState, useEffect } from 'react'
import Image from 'next/image'
import { FaPlay, FaPause, FaVolumeUp, FaVolumeMute, FaExpand, FaCompress } from 'react-icons/fa'

interface CoffeeYouTubePlayerProps {
  videoId: string
  poster?: string | null
  title: string
}

interface YTPlayerInstance {
  playVideo: () => void
  pauseVideo: () => void
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void
  mute: () => void
  unMute: () => void
  isMuted: () => boolean
  getCurrentTime: () => number
  getDuration: () => number
  destroy: () => void
}

interface YTNamespace {
  Player: new (
    el: HTMLElement,
    opts: {
      videoId: string
      host?: string
      width?: string | number
      height?: string | number
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: (e: { target: YTPlayerInstance }) => void
        onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void
      }
    }
  ) => YTPlayerInstance
  PlayerState: {
    ENDED: number
    PLAYING: number
    PAUSED: number
    BUFFERING: number
  }
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null

function loadYouTubeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (ytApiPromise) return ytApiPromise

  ytApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.()
      if (window.YT) resolve(window.YT)
    }

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      tag.async = true
      document.head.appendChild(tag)
    }
  })

  return ytApiPromise
}

const formatTime = (sec: number) => {
  if (!isFinite(sec) || sec < 0) return '0:00'
  const mins = Math.floor(sec / 60)
  const secs = Math.floor(sec % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export default function CoffeeYouTubePlayer({ videoId, poster, title }: CoffeeYouTubePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YTPlayerInstance | null>(null)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [activated, setActivated] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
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

  // Mount YouTube IFrame API only after user clicks Play (keeps homepage super fast)
  useEffect(() => {
    if (!activated || !hostRef.current) return
    let cancelled = false

    loadYouTubeApi().then((YT) => {
      if (cancelled || !hostRef.current) return

      playerRef.current = new YT.Player(hostRef.current, {
        videoId,
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          controls: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          disablekb: 1
        },
        events: {
          onReady: (e) => {
            if (cancelled) return
            setIsReady(true)
            setDuration(e.target.getDuration() || 0)
            e.target.playVideo()
          },
          onStateChange: (e) => {
            if (cancelled) return
            const playing = e.data === YT.PlayerState.PLAYING
            setIsPlaying(playing)
            setDuration(e.target.getDuration() || 0)
            if (playing) {
              scheduleHide()
            } else {
              setShowControls(true)
            }
          }
        }
      })
    })

    return () => {
      cancelled = true
      playerRef.current?.destroy()
      playerRef.current = null
    }
  }, [activated, videoId])

  // Sync current time only while playing
  useEffect(() => {
    if (!isPlaying) return
    const interval = setInterval(() => {
      const p = playerRef.current
      if (!p) return
      const t = p.getCurrentTime()
      const d = p.getDuration()
      if (isFinite(t)) setCurrentTime(t)
      if (isFinite(d) && d > 0) setDuration(d)
    }, 250)
    return () => clearInterval(interval)
  }, [isPlaying])

  const scheduleHide = () => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    setShowControls(true)
    hideTimerRef.current = setTimeout(() => {
      setShowControls(false)
    }, 2500)
  }

  const togglePlay = () => {
    if (!activated) {
      setActivated(true)
      return
    }
    const p = playerRef.current
    if (!p || !isReady) return
    if (isPlaying) {
      p.pauseVideo()
      setIsPlaying(false)
      setShowControls(true)
    } else {
      p.playVideo()
      setIsPlaying(true)
      scheduleHide()
    }
  }

  const toggleMute = () => {
    const p = playerRef.current
    if (!p || !isReady) return
    if (isMuted) {
      p.unMute()
      setIsMuted(false)
    } else {
      p.mute()
      setIsMuted(true)
    }
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const p = playerRef.current
    if (!p || !isReady) return
    const next = Number(e.target.value)
    p.seekTo(next, true)
    setCurrentTime(next)
  }

  const toggleFullscreen = async () => {
    const el = containerRef.current
    if (!el) return
    try {
      if (!document.fullscreenElement) await el.requestFullscreen()
      else await document.exitFullscreen()
    } catch {
      // Ignore fullscreen denial
    }
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
  const coverUrl = poster || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`

  return (
    <div
      ref={containerRef}
      onMouseMove={() => activated && scheduleHide()}
      onTouchStart={() => activated && scheduleHide()}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className="relative w-full h-full bg-black select-none overflow-hidden"
    >
      {/* Thumbnail Cover before activation */}
      {!activated ? (
        <div className="relative w-full h-full">
          <Image
            src={coverUrl}
            alt={title}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-black/25" />
        </div>
      ) : (
        <>
          <div ref={hostRef} className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full [&>iframe]:border-0" />
          {/* Transparent click layer so tapping toggles play/pause instead of YouTube native UI */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            className="absolute inset-0 z-10 bg-transparent cursor-pointer"
          />
        </>
      )}

      {/* Centered Coffee Play Button */}
      {!isPlaying && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={`Play ${title}`}
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/20 hover:bg-black/30 transition-colors cursor-pointer"
        >
          <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-coffee-brown/95 hover:bg-amber-700 text-white border-4 border-amber-200/80 shadow-2xl flex items-center justify-center transition-transform duration-200 hover:scale-110 active:scale-95">
            {activated && !isReady ? (
              <span className="loading loading-spinner loading-md text-white" />
            ) : (
              <FaPlay className="text-xl sm:text-2xl ml-1" />
            )}
          </span>
        </button>
      )}

      {/* Coffee-Styled Bottom Controls Bar (identical to CoffeeVideoPlayer) */}
      <div
        className={`absolute inset-x-0 bottom-0 z-30 bg-linear-to-t from-coffee-dark/95 via-coffee-dark/75 to-transparent px-3 sm:px-4 pt-6 pb-2.5 sm:pb-3 transition-opacity duration-200 ${
          showControls || !activated ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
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
            step={0.5}
            value={currentTime}
            onChange={handleSeek}
            disabled={!isReady}
            aria-label="Seek video"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
          />
        </div>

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
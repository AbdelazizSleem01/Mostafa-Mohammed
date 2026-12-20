'use client'

import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  FaCloudUploadAlt,
  FaPause,
  FaPlay,
  FaRedo,
  FaTimes,
  FaCheckCircle,
  FaExclamationTriangle,
  FaFilm
} from 'react-icons/fa'

const CHUNK_SIZE = 6 * 1024 * 1024 // 6 MB (Cloudinary chunked minimum is 5 MB)
const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100 MB (Cloudinary Free plan video limit)
const MAX_AUTO_RETRIES = 3
const RESUME_TTL_MS = 24 * 60 * 60 * 1000

interface UploadResult {
  url: string
  cloudinaryId: string
}

interface VideoFileUploaderProps {
  onUploaded: (result: UploadResult) => void
  onUploadingChange?: (uploading: boolean) => void
}

interface ResumeState {
  uniqueUploadId: string
  nextChunkIndex: number
  savedAt: number
}

type UploadStatus = 'idle' | 'uploading' | 'paused' | 'retrying' | 'error' | 'done'

const formatBytes = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const formatEta = (seconds: number) => {
  if (!isFinite(seconds) || seconds <= 0) return ''
  if (seconds < 60) return `${Math.ceil(seconds)}s left`
  const mins = Math.floor(seconds / 60)
  const secs = Math.ceil(seconds % 60)
  return `${mins}m ${secs}s left`
}

const getResumeKey = (file: File) =>
  `video_upload_resume:${file.name}:${file.size}:${file.lastModified}`

function loadResumeState(file: File): ResumeState | null {
  try {
    const raw = localStorage.getItem(getResumeKey(file))
    if (!raw) return null
    const parsed = JSON.parse(raw) as ResumeState
    if (!parsed.uniqueUploadId || Date.now() - parsed.savedAt > RESUME_TTL_MS) {
      localStorage.removeItem(getResumeKey(file))
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function saveResumeState(file: File, state: ResumeState) {
  try {
    localStorage.setItem(getResumeKey(file), JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}

function clearResumeState(file: File) {
  try {
    localStorage.removeItem(getResumeKey(file))
  } catch {
    // Ignore
  }
}

export default function VideoFileUploader({
  onUploaded,
  onUploadingChange
}: VideoFileUploaderProps) {
  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState<UploadStatus>('idle')
  const [isDragging, setIsDragging] = useState(false)
  const [uploadedBytes, setUploadedBytes] = useState(0)
  const [currentChunk, setCurrentChunk] = useState(0)
  const [totalChunks, setTotalChunks] = useState(0)
  const [speedBps, setSpeedBps] = useState(0)
  const [retryCount, setRetryCount] = useState(0)
  const [errorMsg, setErrorMsg] = useState('')
  const [resumedNotice, setResumedNotice] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const activeXhrRef = useRef<XMLHttpRequest | null>(null)
  const pausedRef = useRef(false)
  const cancelledRef = useRef(false)
  const uploadIdRef = useRef<string>('')
  const nextChunkRef = useRef<number>(0)

  useEffect(() => {
    onUploadingChange?.(status === 'uploading' || status === 'retrying')
  }, [status, onUploadingChange])

  useEffect(() => {
    return () => {
      cancelledRef.current = true
      activeXhrRef.current?.abort()
    }
  }, [])

  const validateAndSelectFile = (selected: File) => {
    setErrorMsg('')
    setResumedNotice(false)

    if (!selected.type.startsWith('video/')) {
      setErrorMsg('Please choose a valid video file (MP4, WebM, MOV, etc.)')
      return
    }

    if (selected.size > MAX_FILE_SIZE) {
      setErrorMsg('Video is larger than 100 MB. Compress it or paste an external video link instead.')
      return
    }

    const chunks = Math.max(1, Math.ceil(selected.size / CHUNK_SIZE))
    const saved = loadResumeState(selected)

    setFile(selected)
    setTotalChunks(chunks)

    if (saved && saved.nextChunkIndex > 0 && saved.nextChunkIndex < chunks) {
      uploadIdRef.current = saved.uniqueUploadId
      nextChunkRef.current = saved.nextChunkIndex
      setCurrentChunk(saved.nextChunkIndex)
      setUploadedBytes(Math.min(saved.nextChunkIndex * CHUNK_SIZE, selected.size))
      setResumedNotice(true)
      startUpload(selected, saved.nextChunkIndex, saved.uniqueUploadId)
    } else {
      const newId = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
      uploadIdRef.current = newId
      nextChunkRef.current = 0
      setCurrentChunk(0)
      setUploadedBytes(0)
      startUpload(selected, 0, newId)
    }
  }

  const uploadSingleChunk = (
    targetFile: File,
    chunkIndex: number,
    uploadId: string,
    sig: { signature: string; timestamp: number; cloudName: string; apiKey: string; folder: string },
    baseBytes: number
  ): Promise<{ secure_url?: string; public_id?: string }> => {
    return new Promise((resolve, reject) => {
      const start = chunkIndex * CHUNK_SIZE
      const end = Math.min(start + CHUNK_SIZE, targetFile.size)
      const chunkBlob = targetFile.slice(start, end)

      const formData = new FormData()
      formData.append('file', chunkBlob, targetFile.name)
      formData.append('api_key', sig.apiKey)
      formData.append('timestamp', String(sig.timestamp))
      formData.append('signature', sig.signature)
      formData.append('folder', sig.folder)

      const xhr = new XMLHttpRequest()
      activeXhrRef.current = xhr

      let lastTime = Date.now()
      let lastLoaded = 0

      xhr.open('POST', `https://api.cloudinary.com/v1_1/${sig.cloudName}/video/upload`, true)
      xhr.setRequestHeader('X-Unique-Upload-Id', uploadId)
      xhr.setRequestHeader('Content-Range', `bytes ${start}-${end - 1}/${targetFile.size}`)

      xhr.upload.onprogress = (e) => {
        if (!e.lengthComputable) return
        const chunkBytes = Math.min(e.loaded, end - start)
        setUploadedBytes(Math.min(baseBytes + chunkBytes, targetFile.size))

        const now = Date.now()
        const dt = (now - lastTime) / 1000
        if (dt >= 0.35) {
          const delta = e.loaded - lastLoaded
          if (delta > 0) setSpeedBps(delta / dt)
          lastTime = now
          lastLoaded = e.loaded
        }
      }

      xhr.onload = () => {
        activeXhrRef.current = null
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText || '{}'))
          } catch {
            resolve({})
          }
        } else {
          let message = `Upload failed (${xhr.status})`
          try {
            const errJson = JSON.parse(xhr.responseText)
            if (errJson?.error?.message) message = errJson.error.message
          } catch {
            // Keep default message
          }
          reject(new Error(message))
        }
      }

      xhr.onerror = () => {
        activeXhrRef.current = null
        reject(new Error('Network connection interrupted'))
      }

      xhr.onabort = () => {
        activeXhrRef.current = null
        reject(new Error('ABORTED'))
      }

      xhr.send(formData)
    })
  }

  const startUpload = async (targetFile: File, startChunkIndex: number, uploadId: string) => {
    pausedRef.current = false
    cancelledRef.current = false
    setStatus('uploading')
    setErrorMsg('')
    setRetryCount(0)

    const chunks = Math.max(1, Math.ceil(targetFile.size / CHUNK_SIZE))

    let sig: { signature: string; timestamp: number; cloudName: string; apiKey: string; folder: string }
    try {
      const sigRes = await fetch('/api/videos/upload-signature', { method: 'POST' })
      if (!sigRes.ok) {
        const err = await sigRes.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to get upload permission')
      }
      sig = await sigRes.json()
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Failed to initialize upload')
      return
    }

    for (let i = startChunkIndex; i < chunks; i++) {
      if (pausedRef.current || cancelledRef.current) return

      setCurrentChunk(i)
      nextChunkRef.current = i
      const baseBytes = i * CHUNK_SIZE

      let attempt = 0
      let chunkDone = false
      let lastResponse: { secure_url?: string; public_id?: string } = {}

      while (!chunkDone) {
        try {
          lastResponse = await uploadSingleChunk(targetFile, i, uploadId, sig, baseBytes)
          chunkDone = true
          setRetryCount(0)
        } catch (err) {
          if (pausedRef.current || cancelledRef.current || (err instanceof Error && err.message === 'ABORTED')) {
            return
          }

          attempt += 1
          if (attempt <= MAX_AUTO_RETRIES) {
            setStatus('retrying')
            setRetryCount(attempt)
            await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt - 1)))
            if (pausedRef.current || cancelledRef.current) return
            setStatus('uploading')
          } else {
            // Save exact progress so Resume continues from chunk i
            saveResumeState(targetFile, {
              uniqueUploadId: uploadId,
              nextChunkIndex: i,
              savedAt: Date.now()
            })
            setUploadedBytes(baseBytes)
            setSpeedBps(0)
            setStatus('error')
            setErrorMsg(err instanceof Error ? err.message : 'Connection lost')
            return
          }
        }
      }

      const nextIdx = i + 1
      nextChunkRef.current = nextIdx
      setUploadedBytes(Math.min(nextIdx * CHUNK_SIZE, targetFile.size))

      if (nextIdx < chunks) {
        saveResumeState(targetFile, {
          uniqueUploadId: uploadId,
          nextChunkIndex: nextIdx,
          savedAt: Date.now()
        })
      } else {
        clearResumeState(targetFile)
        setStatus('done')
        setSpeedBps(0)
        if (lastResponse.secure_url && lastResponse.public_id) {
          onUploaded({
            url: lastResponse.secure_url,
            cloudinaryId: lastResponse.public_id
          })
        } else {
          setStatus('error')
          setErrorMsg('Upload finished but no video URL was returned.')
        }
      }
    }
  }

  const handlePause = () => {
    pausedRef.current = true
    activeXhrRef.current?.abort()
    if (file) {
      saveResumeState(file, {
        uniqueUploadId: uploadIdRef.current,
        nextChunkIndex: nextChunkRef.current,
        savedAt: Date.now()
      })
      setUploadedBytes(Math.min(nextChunkRef.current * CHUNK_SIZE, file.size))
    }
    setSpeedBps(0)
    setStatus('paused')
  }

  const handleResume = () => {
    if (!file) return
    startUpload(file, nextChunkRef.current, uploadIdRef.current)
  }

  const handleCancel = () => {
    cancelledRef.current = true
    pausedRef.current = false
    activeXhrRef.current?.abort()
    if (file) clearResumeState(file)
    setFile(null)
    setStatus('idle')
    setUploadedBytes(0)
    setCurrentChunk(0)
    setTotalChunks(0)
    setSpeedBps(0)
    setErrorMsg('')
    setResumedNotice(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const percent = file && file.size > 0 ? Math.min(100, Math.round((uploadedBytes / file.size) * 100)) : 0
  const remainingBytes = file ? Math.max(0, file.size - uploadedBytes) : 0
  const etaText = speedBps > 0 ? formatEta(remainingBytes / speedBps) : ''

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0]
          if (picked) validateAndSelectFile(picked)
        }}
      />

      {!file ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragging(false)
            const dropped = e.dataTransfer.files?.[0]
            if (dropped) validateAndSelectFile(dropped)
          }}
          className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 ${
            isDragging
              ? 'border-coffee-brown bg-amber-50 scale-[1.01]'
              : 'border-coffee-medium/50 bg-coffee-light/25 hover:border-coffee-brown hover:bg-coffee-light/40'
          }`}
        >
          <div className="w-14 h-14 bg-coffee-brown rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md">
            <FaCloudUploadAlt className="text-white text-2xl" />
          </div>
          <p className="text-coffee-dark font-bold text-sm sm:text-base">
            Drop your video here or tap to browse
          </p>
          <p className="text-coffee-medium text-xs mt-1">
            MP4, WebM, MOV up to 100 MB • Supports pause &amp; resume if connection drops
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-coffee-light bg-coffee-light/20 p-4 space-y-3">
          {/* File Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-coffee-brown text-white flex items-center justify-center shrink-0">
                <FaFilm />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-coffee-dark text-sm truncate">{file.name}</p>
                <p className="text-xs text-coffee-medium">
                  {formatBytes(uploadedBytes)} / {formatBytes(file.size)}
                  {totalChunks > 1 && ` • Part ${Math.min(currentChunk + 1, totalChunks)} / ${totalChunks}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCancel}
              aria-label="Remove video file"
              className="btn btn-xs btn-circle btn-ghost text-coffee-medium hover:text-red-600 shrink-0"
            >
              <FaTimes />
            </button>
          </div>

          {resumedNotice && status === 'uploading' && (
            <p className="text-xs text-amber-800 bg-amber-100 px-3 py-1.5 rounded-lg">
              Resumed automatically from where your previous upload stopped!
            </p>
          )}

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-coffee-dark">
                {status === 'uploading' && 'Uploading...'}
                {status === 'retrying' && `Connection unstable — retrying (${retryCount}/${MAX_AUTO_RETRIES})...`}
                {status === 'paused' && 'Paused — ready to resume'}
                {status === 'error' && 'Upload interrupted — progress saved'}
                {status === 'done' && 'Upload complete!'}
              </span>
              <span className="text-coffee-brown font-bold">{percent}%</span>
            </div>

            <div className="w-full h-3 bg-coffee-light rounded-full overflow-hidden border border-coffee-medium/20">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percent}%` }}
                transition={{ ease: 'easeOut', duration: 0.25 }}
                className={`h-full rounded-full ${
                  status === 'done'
                    ? 'bg-green-500'
                    : status === 'error'
                      ? 'bg-red-500'
                      : status === 'paused'
                        ? 'bg-amber-500'
                        : 'bg-linear-to-r from-coffee-brown via-amber-600 to-coffee-brown animate-pulse'
                }`}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-coffee-medium">
              <span>{speedBps > 0 ? `${formatBytes(speedBps)}/s` : status === 'done' ? 'Ready to save' : ''}</span>
              <span>{etaText}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {(status === 'uploading' || status === 'retrying') && (
              <button
                type="button"
                onClick={handlePause}
                className="btn btn-xs sm:btn-sm btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
              >
                <FaPause className="text-xs" />
                Pause
              </button>
            )}

            {status === 'paused' && (
              <button
                type="button"
                onClick={handleResume}
                className="btn btn-xs sm:btn-sm bg-coffee-brown hover:bg-coffee-dark text-white border-none gap-1.5"
              >
                <FaPlay className="text-xs" />
                Resume ({percent}%)
              </button>
            )}

            {status === 'error' && (
              <button
                type="button"
                onClick={handleResume}
                className="btn btn-xs sm:btn-sm bg-coffee-brown hover:bg-coffee-dark text-white border-none gap-1.5"
              >
                <FaRedo className="text-xs" />
                Resume from {percent}%
              </button>
            )}

            {status === 'done' && (
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-green-700">
                <FaCheckCircle />
                Video uploaded! Fill title &amp; description, then click Save.
              </span>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="text-red-600 text-xs flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <FaExclamationTriangle className="shrink-0" />
          <span>{errorMsg}</span>
        </p>
      )}
    </div>
  )
}
'use client'

import { useState, useEffect } from 'react'
import { signIn, useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { FaCoffee, FaEnvelope, FaLock, FaEye, FaEyeSlash, FaKey } from 'react-icons/fa'
import { motion } from 'framer-motion'

export default function Login() {
  const { status } = useSession()
  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const router = useRouter()

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/admin/dashboard')
    }
  }, [status, router])

  const switchMode = (nextMode: 'password' | 'otp') => {
    setMode(nextMode)
    setError('')
    setInfo('')
    if (nextMode === 'password') {
      setOtp('')
      setOtpSent(false)
    }
  }

  const handleSendOtp = async () => {
    if (!email.trim()) {
      setError('Please enter your email first')
      return
    }

    setLoading(true)
    setError('')
    setInfo('')

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to send login code')
      } else {
        setOtpSent(true)
        setInfo('If this email is registered, a 6-digit login code has been sent.')
      }
    } catch {
      setError('Failed to send login code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (mode === 'otp' && !otpSent) {
      await handleSendOtp()
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await signIn('credentials', {
        email: email.trim(),
        ...(mode === 'otp' ? { otp: otp.trim() } : { password }),
        redirect: false
      })

      if (result?.error) {
        setError(mode === 'otp' ? 'Invalid or expired code' : 'Invalid email or password')
      } else {
        router.push('/admin/dashboard')
      }
    } catch {
      setError('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light via-amber-50 to-coffee-light p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card bg-white shadow-2xl w-full max-w-md"
      >
        <div className="card-body p-8">
          {/* Header */}
          <div className="text-center mb-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2 }}
              className="w-16 h-16 bg-coffee-brown rounded-full flex items-center justify-center mx-auto mb-4"
            >
              <FaCoffee className="text-white text-2xl" />
            </motion.div>
            <h2 className="card-title justify-center text-2xl text-coffee-dark mb-2">
              Admin Login
            </h2>
            <p className="text-coffee-medium">
              Access your portfolio dashboard
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-coffee-light mb-6">
            <button
              type="button"
              onClick={() => switchMode('password')}
              className={`btn btn-sm border-0 ${
                mode === 'password'
                  ? 'bg-coffee-brown text-white hover:bg-coffee-dark'
                  : 'bg-transparent text-coffee-dark hover:bg-white/60'
              }`}
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => switchMode('otp')}
              className={`btn btn-sm border-0 ${
                mode === 'otp'
                  ? 'bg-coffee-brown text-white hover:bg-coffee-dark'
                  : 'bg-transparent text-coffee-dark hover:bg-white/60'
              }`}
            >
              Email Code
            </button>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="alert alert-error"
              >
                <span>{error}</span>
              </motion.div>
            )}

            {info && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="alert alert-info"
              >
                <span>{info}</span>
              </motion.div>
            )}

            {/* Email Field */}
            <div className="form-control">
              <label className="label">
                <span className="label-text text-coffee-dark">Email</span>
              </label>
              <div className="relative">
                <FaEnvelope className="absolute z-10 left-3 top-1/2 transform -translate-y-1/2 text-coffee-medium" />
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input input-bordered w-full pl-10 bg-coffee-light border-coffee-medium text-coffee-dark"
                  placeholder="Enter your admin email"
                  required
                />
              </div>
            </div>

            {mode === 'password' ? (
              /* Password Field */
              <div className="form-control">
                <label className="label">
                  <span className="label-text text-coffee-dark">Password</span>
                </label>
                <div className="relative">
                  <FaLock className="absolute z-10 left-3 top-1/2 transform -translate-y-1/2 text-coffee-medium" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input input-bordered w-full pl-10 pr-10 bg-coffee-light border-coffee-medium text-coffee-dark"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-coffee-medium hover:text-coffee-dark"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>
            ) : (
              otpSent && (
                /* OTP Code Field */
                <div className="form-control">
                  <label className="label">
                    <span className="label-text text-coffee-dark">6-Digit Code</span>
                  </label>
                  <div className="relative">
                    <FaKey className="absolute z-10 left-3 top-1/2 transform -translate-y-1/2 text-coffee-medium" />
                    <input
                      type="text"
                      name="otp"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      className="input input-bordered w-full pl-10 tracking-widest bg-coffee-light border-coffee-medium text-coffee-dark"
                      placeholder="123456"
                      required
                    />
                  </div>
                  <div className="mt-2 text-right">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleSendOtp}
                      className="text-sm text-coffee-brown hover:underline"
                    >
                      Resend code
                    </button>
                  </div>
                </div>
              )
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full py-3 text-lg"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="loading loading-spinner loading-sm"></div>
                  {mode === 'otp' && !otpSent ? 'Sending code...' : 'Signing in...'}
                </span>
              ) : mode === 'otp' ? (
                otpSent ? 'Verify & Sign In' : 'Send Login Code'
              ) : (
                'Sign In'
              )}
            </button>

            <p className="text-center text-xs text-coffee-medium">
              Your session stays active for 30 days on this device.
            </p>
          </form>
        </div>
      </motion.div>
    </div>
  )
}
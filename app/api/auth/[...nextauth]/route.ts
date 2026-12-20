import NextAuth, { AuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import dbConnect from '@/lib/dbConnect'
import Admin from '@/models/Admin'

const THIRTY_DAYS = 30 * 24 * 60 * 60
const MAX_OTP_ATTEMPTS = 5

export const authOptions: AuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        otp: { label: 'Login Code', type: 'text' }
      },
      async authorize(credentials) {
        try {
          const email = credentials?.email?.trim()
          const password = credentials?.password
          const otp = credentials?.otp?.trim()

          if (!email || (!password && !otp)) {
            return null
          }

          await dbConnect()

          const adminCount = await Admin.countDocuments()

          if (adminCount === 0 && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH) {
            await Admin.create({
              email: process.env.ADMIN_EMAIL,
              password: process.env.ADMIN_PASSWORD_HASH
            })
          }

          const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          const admin = await Admin.findOne({ email: { $regex: `^${escaped}$`, $options: 'i' } })

          if (!admin) {
            return null
          }

          if (otp) {
            const notExpired = admin.otpExpiresAt && admin.otpExpiresAt.getTime() > Date.now()
            const attempts = admin.otpAttempts ?? 0

            if (!admin.otpHash || !notExpired || attempts >= MAX_OTP_ATTEMPTS) {
              return null
            }

            const isOtpValid = await bcrypt.compare(otp, admin.otpHash)
            if (isOtpValid) {
              admin.otpHash = null
              admin.otpExpiresAt = null
              admin.otpAttempts = 0
              await admin.save()

              return {
                id: admin._id.toString(),
                email: admin.email,
                name: 'Admin'
              }
            }

            admin.otpAttempts = attempts + 1
            if (admin.otpAttempts >= MAX_OTP_ATTEMPTS) {
              admin.otpHash = null
              admin.otpExpiresAt = null
            }
            await admin.save()
            return null
          }

          if (!password) {
            return null
          }

          const isValid = await bcrypt.compare(password, admin.password)

          if (isValid) {
            return {
              id: admin._id.toString(),
              email: admin.email,
              name: 'Admin'
            }
          }

          return null
        } catch (error) {
          return null
        }
      }
    })
  ],
  session: {
    strategy: 'jwt',
    maxAge: THIRTY_DAYS
  },
  jwt: {
    maxAge: THIRTY_DAYS
  },
  pages: {
    signIn: '/login'
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
      }
      return session
    }
  }
}

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }
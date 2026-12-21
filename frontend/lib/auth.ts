import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { nextCookies } from 'better-auth/next-js'
import { db, schema } from '@/lib/db'

const isDev = process.env.NODE_ENV === 'development'

const v0PreviewOrigins = [
  process.env.V0_RUNTIME_URL,
  process.env.V0_DEV_APP_URL,
  process.env.V0_BUILD_URL,
  process.env.V0_SANDBOX_URL,
].filter((value): value is string => Boolean(value))

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url }) {
      // No transactional email provider is connected yet. Log the single-use
      // link so the flow can be completed and wire an email sender here.
      console.log(`[v0] Password reset link requested for ${user.email}: ${url}`)
    },
  },
  user: {
    additionalFields: {
      role: { type: 'string', defaultValue: 'farmer', input: false },
      phone: { type: 'string', required: true, input: true },
      regionId: { type: 'string', required: false, input: true },
      district: { type: 'string', required: false, input: true },
      crops: { type: 'string', required: false, input: true, defaultValue: '[]' },
      disabled: { type: 'boolean', defaultValue: false, input: false },
      verified: { type: 'boolean', defaultValue: false, input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  trustedOrigins: [
    ...(isDev
      ? [
          'http://localhost:3000',
          ...v0PreviewOrigins,
          // The workspace runtime does not always expose V0_*_URL to the dev
          // server, so the v0.build preview host is trusted in development.
          ...(v0PreviewOrigins.length === 0 ? ['https://*.v0.build'] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  ...(isDev
    ? {
        advanced: {
          // The v0 preview renders inside a cross-site iframe; without these
          // attributes a successful sign-in would not persist its cookie.
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
  plugins: [nextCookies()],
})

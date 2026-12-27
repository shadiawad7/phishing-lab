const connectSources = ["'self'"]
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
if (supabaseUrl) {
  try {
    const url = new URL(supabaseUrl)
    if (url.protocol === 'https:' || url.protocol === 'http:') connectSources.push(url.origin)
  } catch {
    // Invalid environment values are reported by the Supabase client.
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: "object-src 'none'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'" },
          { key: 'Content-Security-Policy-Report-Only', value: `default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src ${connectSources.join(' ')}; base-uri 'self'; form-action 'self'` },
        ],
      },
    ]
  },
}

export default nextConfig

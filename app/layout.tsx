import { Geist, Geist_Mono } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { ThemeProvider } from '@/components/theme-provider'
import { AuthProvider } from '@/components/auth-provider'
import { createClient } from '@/lib/supabase/server'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Phishing Lab | Aprende a detectar el engaño',
  description: 'Plataforma abierta de formación en ciberseguridad para reconocer phishing, smishing, quishing y sitios web fraudulentos.',
  applicationName: 'Phishing Lab',
  generator: 'Phishing Lab · UPV',
}

export const viewport: Viewport = {
  colorScheme: 'dark light',
  themeColor: '#081522',
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const initialUser = user ? { id: user.id, email: user.email } : null

  return (
    <html lang="es" className="bg-background">
      <body className={`${geist.variable} ${geistMono.variable} font-sans antialiased`}><ThemeProvider><AuthProvider initialUser={initialUser}>{children}</AuthProvider></ThemeProvider></body>
    </html>
  )
}
